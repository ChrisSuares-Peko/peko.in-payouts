import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { getVendorBusinessDetailApi, submitGovernmentServiceApplicationApi, submitTrademarkFilingApi } from '../../apis';
import { lookupObjectionApplicationApi } from '../../apis/objection';
import useExpeditedApplicationData from '../../hooks/useExpeditedApplicationData';
import ExpeditedTrademarkRegistrationForm from '../../pages/ExpeditedTrademarkRegistrationForm';
import { ExpeditedApplicantDetailsValues, Service } from '../../types';
import { EMPTY_EXPEDITED_VALUES, EXPEDITED_STEP_TITLES } from '../../utils/expeditedTrademarkForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/useExpeditedApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    getVendorBusinessDetailApi: vi.fn(),
    submitGovernmentServiceApplicationApi: vi.fn(),
    submitTrademarkFilingApi: vi.fn(),
}));

vi.mock('../../apis/objection', () => ({
    lookupObjectionApplicationApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({
    default: ({ engagementId }: { engagementId: string | null }) => <div data-testid="rm-card">rm:{engagementId}</div>,
}));

vi.mock('../../components/StepProgress', () => ({
    default: ({ currentStep }: { currentStep: number }) => <div data-testid="step-progress">progress:{currentStep}</div>,
}));

// Step components are presentational — stubbed so this test drives the page's own handlers
// and reads Formik's values back out.
vi.mock('../../components/expeditedTrademark/ExpeditedApplicationDetailsStep', () => ({
    default: function MockExpeditedApplicationDetailsStep(props: {
        isLookingUp: boolean;
        lookupError: string | null;
        businessOptions: { label: string; value: string }[];
        isLoadingBusinesses: boolean;
        isAuthorizedPersonLocked: boolean;
        hasSelectedApplicant: boolean;
        onApplicationNumberChange: (value: string) => void;
        onSelectBusiness: (applicationId: string) => void;
    }) {
        const { values } = useFormikContext<ExpeditedApplicantDetailsValues>();
        return (
            <div data-testid="details-step">
                <output data-testid="values">{JSON.stringify(values)}</output>
                <output data-testid="options">{JSON.stringify(props.businessOptions)}</output>
                <span>loadingBusinesses:{String(props.isLoadingBusinesses)}</span>
                <span>locked:{String(props.isAuthorizedPersonLocked)}</span>
                <span>selected:{String(props.hasSelectedApplicant)}</span>
                {props.lookupError && <span>{props.lookupError}</span>}
                <button type="button" onClick={() => props.onApplicationNumberChange('1234567')}>
                    type number
                </button>
                <button type="button" onClick={() => props.onApplicationNumberChange('')}>
                    clear number
                </button>
                <button type="button" onClick={() => props.onSelectBusiness('555')}>
                    select company
                </button>
                <button type="button" onClick={() => props.onSelectBusiness('APP-2')}>
                    select proprietor
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/expeditedTrademark/ExpeditedOverviewStep', () => ({
    default: (props: {
        values: ExpeditedApplicantDetailsValues;
        isPreviewConfirmed: boolean;
        onConfirmChange: (checked: boolean) => void;
        onEdit: (step: number) => void;
        onBack: () => void;
        onSubmit: () => void;
        isSubmitting: boolean;
    }) => (
        <div data-testid="overview-step">
            <span>overview:{props.values.brand}</span>
            <span>confirmed:{String(props.isPreviewConfirmed)}</span>
            <span>submitting:{String(props.isSubmitting)}</span>
            <button type="button" onClick={() => props.onConfirmChange(true)}>
                confirm
            </button>
            <button type="button" onClick={() => props.onEdit(0)}>
                edit
            </button>
            <button type="button" onClick={props.onBack}>
                back
            </button>
            <button type="button" onClick={props.onSubmit}>
                submit
            </button>
        </div>
    ),
}));

// antd's first render is slow on a cold, parallel run — the 5s default flakes.
vi.setConfig({ testTimeout: 30000 });

const mockService: Service = {
    id: 30,
    serviceId: 300,
    name: 'Expedited Trademark Registration',
    slug: 'expedited-trademark-registration',
    accessKey: 'govt_expedited_trademark',
    description: 'Expedite your trademark examination',
    category: 'Trademark',
    tab: 'Mandatory',
    duration: '3 days',
    price: 8000,
    govtFee: 0,
};

const businesses = [
    { application_id: 555, business_name: 'Peko Pvt Ltd', constitution: 'Private Limited' },
    { application_id: 'APP-2', business_name: 'Jane Doe', constitution: 'Proprietorship' },
];

const validValues: ExpeditedApplicantDetailsValues = {
    applicationNumber: '1234567',
    brand: 'Peko',
    trademarkClass: 'Class 9',
    applicationDate: '15-03-2024',
    applicantBusinessId: '555',
    applicantName: 'Peko Pvt Ltd',
    entityType: 'Private Limited',
    salutation: 'Mr.',
    authorizedPerson: 'John Doe',
    applicantAddress: '12 MG Road, Bengaluru',
    declarationReason: 'Urgent product launch next month',
};

const lookupResult = {
    tm_info: { tm_applied_for: 'Peko', class: '9' },
    identical: [],
    status: 1,
    search_term: '1234567',
};

const mockNavigate = vi.fn();
const setCurrentStep = vi.fn();

const dataValue = (overrides: Record<string, unknown> = {}) => ({
    userId: 42,
    role: 'corporate',
    navigate: mockNavigate,
    selectedService: mockService,
    isFetchingService: false,
    engagementId: 'ENG-1',
    applicationRowId: 7,
    hasCheckedDraft: true,
    currentStep: 0,
    setCurrentStep,
    initialValues: EMPTY_EXPEDITED_VALUES,
    businesses,
    isLoadingBusinesses: false,
    ...overrides,
});

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as ExpeditedApplicantDetailsValues;

describe('ExpeditedTrademarkRegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useExpeditedApplicationData as Mock).mockReturnValue(dataValue());
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (submitTrademarkFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        (lookupObjectionApplicationApi as Mock).mockResolvedValue(lookupResult);
        (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);
    });

    it('shows a skeleton while the service is fetching', () => {
        (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ isFetchingService: true }));

        const { container } = render(<ExpeditedTrademarkRegistrationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('redirects to explore when there is no selected service', () => {
        (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ selectedService: null }));

        const { container } = render(<ExpeditedTrademarkRegistrationForm />);

        expect(container).toBeEmptyDOMElement();
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
    });

    it('shows a skeleton until the draft has been checked', () => {
        (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ hasCheckedDraft: false }));

        const { container } = render(<ExpeditedTrademarkRegistrationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
    });

    it('renders the title, step label, progress, details step and RM card on the first step', () => {
        render(<ExpeditedTrademarkRegistrationForm />);

        expect(screen.getByRole('heading', { name: 'Expedited Trademark Registration - Application' })).toBeInTheDocument();
        expect(screen.getByText(`Step 1 of ${EXPEDITED_STEP_TITLES.length}: Application Details`)).toBeInTheDocument();
        expect(screen.getByTestId('step-progress')).toHaveTextContent('progress:0');
        expect(screen.getByTestId('details-step')).toBeInTheDocument();
        expect(screen.getByTestId('rm-card')).toHaveTextContent('rm:ENG-1');
        expect(screen.getByRole('button', { name: 'Draft & Continue' })).toBeInTheDocument();
        expect(screen.queryByTestId('overview-step')).not.toBeInTheDocument();
    });

    it('maps businesses to string-valued select options', () => {
        render(<ExpeditedTrademarkRegistrationForm />);

        expect(JSON.parse(screen.getByTestId('options').textContent!)).toEqual([
            { label: 'Peko Pvt Ltd', value: '555' },
            { label: 'Jane Doe', value: 'APP-2' },
        ]);
        expect(screen.getByText('loadingBusinesses:false')).toBeInTheDocument();
    });

    it('passes the business loading state through', () => {
        (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ isLoadingBusinesses: true }));

        render(<ExpeditedTrademarkRegistrationForm />);

        expect(screen.getByText('loadingBusinesses:true')).toBeInTheDocument();
    });

    it('derives the applicant-selected and locked flags from the values', () => {
        (useExpeditedApplicationData as Mock).mockReturnValue(
            dataValue({ initialValues: { ...EMPTY_EXPEDITED_VALUES, applicantBusinessId: 'APP-2', entityType: 'Proprietorship' } })
        );

        render(<ExpeditedTrademarkRegistrationForm />);

        expect(screen.getByText('selected:true')).toBeInTheDocument();
        expect(screen.getByText('locked:true')).toBeInTheDocument();
    });

    it('does not lock Authorized Person for a fresh application', () => {
        render(<ExpeditedTrademarkRegistrationForm />);

        expect(screen.getByText('selected:false')).toBeInTheDocument();
        expect(screen.getByText('locked:false')).toBeInTheDocument();
    });

    describe('application number lookup', () => {
        it('fills brand and class after the debounce', async () => {
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            expect(lookupObjectionApplicationApi).not.toHaveBeenCalled();
            await waitFor(() => expect(lookupObjectionApplicationApi).toHaveBeenCalledWith(42, 'corporate', '1234567'), {
                timeout: 2000,
            });
            await waitFor(() => expect(formValues().brand).toBe('Peko'));
            expect(formValues().trademarkClass).toBe('Class 9');
        });

        it('leaves class empty when the vendor omits it', async () => {
            (lookupObjectionApplicationApi as Mock).mockResolvedValue({ ...lookupResult, tm_info: { tm_applied_for: 'Peko', class: '' } });
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            await waitFor(() => expect(formValues().brand).toBe('Peko'), { timeout: 2000 });
            expect(formValues().trademarkClass).toBe('');
        });

        it('shows an error and clears brand and class when nothing is found', async () => {
            (lookupObjectionApplicationApi as Mock).mockResolvedValue(null);
            (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            expect(await screen.findByText('Application details not found', {}, { timeout: 2000 })).toBeInTheDocument();
            expect(formValues().brand).toBe('');
            expect(formValues().trademarkClass).toBe('');
            // Only the lookup-driven fields are cleared on a miss.
            expect(formValues().applicantName).toBe('Peko Pvt Ltd');
        });

        it('resets the whole form when the application number is cleared', async () => {
            (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'clear number' }));

            await waitFor(() => expect(formValues().applicantName).toBe(''));
            expect(formValues()).toEqual({ ...EMPTY_EXPEDITED_VALUES, applicationNumber: '1234567' });
            await new Promise((resolve) => {
                setTimeout(resolve, 700);
            });
            expect(lookupObjectionApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('business selection', () => {
        it('fills entity type and applicant name for a company without locking Authorized Person', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({
                business: { business_name: 'Peko Private Limited', trade_name: 'Peko', constitution: 'Private Limited' },
            });
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select company' }));

            await waitFor(() => expect(formValues().applicantName).toBe('Peko Private Limited'));
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(42, 'corporate', '555');
            expect(formValues()).toMatchObject({
                applicantBusinessId: '555',
                entityType: 'Private Limited',
                authorizedPerson: '',
            });
            expect(screen.getByText('selected:true')).toBeInTheDocument();
            expect(screen.getByText('locked:false')).toBeInTheDocument();
        });

        it('builds the proprietor name and auto-fills Authorized Person for a proprietorship', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({
                business: { business_name: 'Jane Doe', trade_name: 'Jane Foods', constitution: 'Proprietorship' },
            });
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select proprietor' }));

            await waitFor(() => expect(formValues().applicantName).toBe('Jane Doe Proprietor of Jane Foods'));
            expect(formValues()).toMatchObject({
                applicantBusinessId: 'APP-2',
                entityType: 'Proprietorship',
                authorizedPerson: 'Jane Doe Proprietor of Jane Foods',
            });
            expect(screen.getByText('locked:true')).toBeInTheDocument();
        });

        it('falls back to the list row when the detail call returns nothing', async () => {
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select proprietor' }));

            // No trade name on list rows, so the proprietor name is just the business name.
            await waitFor(() => expect(formValues().applicantName).toBe('Jane Doe'));
            expect(formValues()).toMatchObject({ entityType: 'Proprietorship', authorizedPerson: 'Jane Doe' });
        });
    });

    describe('Draft & Continue', () => {
        it('does not advance or save when the form is invalid', async () => {
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Draft & Continue' }));

            await waitFor(() => expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled());
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft and advances when the form is valid', async () => {
            (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Draft & Continue' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 42,
                userType: 'corporate',
                accessKey: 'govt_expedited_trademark',
                applicationId: 7,
                formData: { expeditedForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues, applicationRowId: null }));
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Draft & Continue' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('overview step', () => {
        const renderOverview = () => {
            (useExpeditedApplicationData as Mock).mockReturnValue(dataValue({ currentStep: 1, initialValues: validValues }));
            render(<ExpeditedTrademarkRegistrationForm />);
        };

        it('renders the overview step without the details step or RM card', () => {
            renderOverview();

            expect(screen.getByText(`Step 2 of ${EXPEDITED_STEP_TITLES.length}: Review & Submit`)).toBeInTheDocument();
            expect(screen.getByText('overview:Peko')).toBeInTheDocument();
            expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
            expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
        });

        it('goes back a step', () => {
            renderOverview();

            fireEvent.click(screen.getByRole('button', { name: 'back' }));

            expect(setCurrentStep).toHaveBeenCalledWith(0);
        });

        it('jumps to the edited step and resets the confirmation', async () => {
            renderOverview();

            fireEvent.click(screen.getByRole('button', { name: 'confirm' }));
            expect(await screen.findByText('confirmed:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'edit' }));

            expect(setCurrentStep).toHaveBeenCalledWith(0);
            expect(await screen.findByText('confirmed:false')).toBeInTheDocument();
        });

        it('submits the filing, shows a success toast and navigates to tracking', async () => {
            renderOverview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitTrademarkFilingApi).toHaveBeenCalledWith(42, 'corporate', 'govt_expedited_trademark', validValues, 7);
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Expedited trademark application submitted successfully.', variant: 'success' },
            });
            expect(mockNavigate).toHaveBeenCalledWith(
                `${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`,
                {
                    state: {
                        application: {
                            id: 99,
                            applicationId: '1234567',
                            engagementId: 'ENG-1',
                            status: 'COMPLETED',
                            paymentStatus: 'COMPLETED',
                            createdOn: expect.any(String),
                            serviceName: 'Expedited Trademark Registration',
                            legalBusinessName: 'Peko Pvt Ltd',
                        },
                    },
                }
            );
        });

        it('shows an error toast and stays put when the filing fails', async () => {
            (submitTrademarkFilingApi as Mock).mockResolvedValue(null);
            renderOverview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: {
                        description: 'Unable to submit the expedited trademark application. Please try again.',
                        variant: 'error',
                    },
                })
            );
            expect(mockNavigate).not.toHaveBeenCalled();
            expect(screen.getByText('submitting:false')).toBeInTheDocument();
        });

        it('does nothing when the service has no access key', async () => {
            (useExpeditedApplicationData as Mock).mockReturnValue(
                dataValue({ currentStep: 1, initialValues: validValues, selectedService: { ...mockService, accessKey: '' } })
            );
            render(<ExpeditedTrademarkRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(submitTrademarkFilingApi).not.toHaveBeenCalled());
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });
});
