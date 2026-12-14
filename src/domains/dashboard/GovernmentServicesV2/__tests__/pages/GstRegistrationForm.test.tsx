import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import useGstApplicationData from '../../hooks/useGstApplicationData';
import GstRegistrationForm from '../../pages/GstRegistrationForm';
import { GstApplicationValues, Service } from '../../types';
import { EMPTY_GST_VALUES, GST_STEP_TITLES } from '../../utils/gstForm';

const mockFormBody = vi.fn();

vi.mock('../../hooks/useGstApplicationData', () => ({ default: vi.fn() }));

// GstFormBody owns useGstFormActions — stubbed so this test only covers the page shell.
vi.mock('../../components/GstFormBody', () => ({
    default: (props: { values: GstApplicationValues; currentStep: number }) => {
        mockFormBody(props);
        return <div data-testid="form-body">business:{props.values.businessName}</div>;
    },
}));

const mockService: Service = {
    id: 10,
    serviceId: 79,
    name: 'GST Registration',
    slug: 'gst-registration',
    accessKey: 'govt_gst_registration',
    description: 'Register for GST',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 'Free',
};

const mockNavigate = vi.fn();
const goBack = vi.fn();
const setCurrentStep = vi.fn();
const INITIAL_VALUES = { ...EMPTY_GST_VALUES, businessName: 'Peko Pvt Ltd' };

const dataValue = (overrides: Record<string, unknown> = {}) => ({
    userId: 42,
    role: 'corporate',
    selectedService: mockService,
    isFetchingService: false,
    isLoadingBusiness: false,
    currentStep: 0,
    setCurrentStep,
    lastLookedUpPincode: { current: '' },
    gid: 'GID-1',
    applicationNumber: 'APP-555',
    engagementId: 'ENG-1',
    applicationRowId: 7,
    initialValues: INITIAL_VALUES,
    goBack,
    navigate: mockNavigate,
    ...overrides,
});

// antd's first render is slow on a cold, parallel run — the 5s default flakes.
vi.setConfig({ testTimeout: 30000 });

describe('GstRegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useGstApplicationData as Mock).mockReturnValue(dataValue());
    });

    it('shows a skeleton while the service is fetching', () => {
        (useGstApplicationData as Mock).mockReturnValue(dataValue({ isFetchingService: true }));

        const { container } = render(<GstRegistrationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('form-body')).not.toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('redirects to explore when there is no selected service', () => {
        (useGstApplicationData as Mock).mockReturnValue(dataValue({ selectedService: null }));

        const { container } = render(<GstRegistrationForm />);

        expect(container).toBeEmptyDOMElement();
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
    });

    it('shows a skeleton while the business is loading', () => {
        (useGstApplicationData as Mock).mockReturnValue(dataValue({ isLoadingBusiness: true }));

        const { container } = render(<GstRegistrationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('form-body')).not.toBeInTheDocument();
    });

    it('renders the title, step label and step progress for the first step', () => {
        render(<GstRegistrationForm />);

        expect(screen.getByRole('heading', { name: 'GST Registration - Application' })).toBeInTheDocument();
        expect(screen.getByText(`Step 1 of ${GST_STEP_TITLES.length}: Applicant Details`)).toBeInTheDocument();
        GST_STEP_TITLES.forEach((title) => {
            expect(screen.getAllByText(title, { exact: false }).length).toBeGreaterThan(0);
        });
    });

    it('reflects the current step in the step label', () => {
        (useGstApplicationData as Mock).mockReturnValue(dataValue({ currentStep: 4 }));

        render(<GstRegistrationForm />);

        expect(screen.getByText(`Step 5 of ${GST_STEP_TITLES.length}: Review & Submit`)).toBeInTheDocument();
    });

    it('seeds Formik with the initial values and passes page data to the form body', () => {
        render(<GstRegistrationForm />);

        expect(screen.getByTestId('form-body')).toHaveTextContent('business:Peko Pvt Ltd');
        expect(mockFormBody).toHaveBeenCalledWith(
            expect.objectContaining({
                values: INITIAL_VALUES,
                userId: 42,
                role: 'corporate',
                selectedService: mockService,
                applicationRowId: 7,
                applicationNumber: 'APP-555',
                engagementId: 'ENG-1',
                currentStep: 0,
                setCurrentStep,
                navigate: mockNavigate,
                goBack,
                setFieldValue: expect.any(Function),
                validateForm: expect.any(Function),
                setTouched: expect.any(Function),
                setErrors: expect.any(Function),
            })
        );
    });
});
