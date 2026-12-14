import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { submitGovernmentServiceApplicationApi, submitTrademarkFilingApi } from '../../apis';
import { lookupObjectionApplicationApi } from '../../apis/objection';
import useObjectionApplicationData from '../../hooks/useObjectionApplicationData';
import TrademarkObjectionForm from '../../pages/TrademarkObjectionForm';
import { ObjectionApplicantDetailsValues, Service } from '../../types';
import { EMPTY_OBJECTION_VALUES, OBJECTION_STEP_TITLES } from '../../utils/objectionForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/useObjectionApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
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
vi.mock('../../components/objection/ObjectionApplicationDetailsStep', () => ({
    default: function MockObjectionApplicationDetailsStep(props: {
        isLookingUp: boolean;
        lookupError: string | null;
        isFetched: boolean;
        onApplicationNumberChange: (value: string) => void;
    }) {
        const { values } = useFormikContext<ObjectionApplicantDetailsValues>();
        return (
            <div data-testid="details-step">
                <output data-testid="values">{JSON.stringify(values)}</output>
                <span>isFetched:{String(props.isFetched)}</span>
                <span>isLookingUp:{String(props.isLookingUp)}</span>
                {props.lookupError && <span>{props.lookupError}</span>}
                <button type="button" onClick={() => props.onApplicationNumberChange('1234567')}>
                    type number
                </button>
                <button type="button" onClick={() => props.onApplicationNumberChange('  ')}>
                    clear number
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/objection/ObjectionReviewStep', () => ({
    default: (props: {
        values: ObjectionApplicantDetailsValues;
        authorizedPersonLabel: string;
        isPreviewConfirmed: boolean;
        onConfirmChange: (checked: boolean) => void;
        onEdit: (step: number) => void;
        onBack: () => void;
        onSubmit: () => void;
        isSubmitting: boolean;
    }) => (
        <div data-testid="review-step">
            <span>review:{props.values.brand}</span>
            <span>authorized:{props.authorizedPersonLabel}</span>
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
    id: 20,
    serviceId: 200,
    name: 'Trademark Objection',
    slug: 'trademark-objection',
    accessKey: 'govt_trademark_objection',
    description: 'Respond to a trademark objection',
    category: 'Trademark',
    tab: 'Mandatory',
    duration: '7 days',
    price: 3000,
    govtFee: 0,
};

const validValues: ObjectionApplicantDetailsValues = {
    applicationNumber: '1234567',
    brand: 'Peko',
    trademarkClass: 'Class 9',
    applicationDate: '15-03-2024',
    noticeDate: '01-06-2024',
    applicantName: 'Peko Pvt Ltd',
    applicantAddress: '12 MG Road, Bengaluru',
    salutation: 'Mr.',
    authorizedPerson: 'John Doe',
    objectionSections: ['9(1)(a)'],
    proofAvailable: [],
};

const lookupResult = {
    tm_info: {
        tm_applied_for: 'Peko',
        class: '9',
        application_date: '2024-03-15',
        proprietor_name: 'Peko Pvt Ltd',
        proprietor_address: '12 MG Road, Bengaluru',
    },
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
    initialValues: EMPTY_OBJECTION_VALUES,
    ...overrides,
});

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as ObjectionApplicantDetailsValues;

describe('TrademarkObjectionForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useObjectionApplicationData as Mock).mockReturnValue(dataValue());
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (submitTrademarkFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        (lookupObjectionApplicationApi as Mock).mockResolvedValue(lookupResult);
    });

    it('shows a skeleton while the service is fetching', () => {
        (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ isFetchingService: true }));

        const { container } = render(<TrademarkObjectionForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('redirects to explore when there is no selected service', () => {
        (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ selectedService: null }));

        const { container } = render(<TrademarkObjectionForm />);

        expect(container).toBeEmptyDOMElement();
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
    });

    it('shows a skeleton until the draft has been checked', () => {
        (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ hasCheckedDraft: false }));

        const { container } = render(<TrademarkObjectionForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
    });

    it('renders the title, step label, progress, details step and RM card on the first step', () => {
        render(<TrademarkObjectionForm />);

        expect(screen.getByRole('heading', { name: 'Trademark Objection - Application' })).toBeInTheDocument();
        expect(screen.getByText(`Step 1 of ${OBJECTION_STEP_TITLES.length}: Application Details`)).toBeInTheDocument();
        expect(screen.getByTestId('step-progress')).toHaveTextContent('progress:0');
        expect(screen.getByTestId('details-step')).toBeInTheDocument();
        expect(screen.getByTestId('rm-card')).toHaveTextContent('rm:ENG-1');
        expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
        expect(screen.queryByTestId('review-step')).not.toBeInTheDocument();
    });

    it('starts unfetched for a fresh application', () => {
        render(<TrademarkObjectionForm />);

        expect(screen.getByText('isFetched:false')).toBeInTheDocument();
    });

    it('treats a resumed draft with a brand as already fetched', async () => {
        (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));

        render(<TrademarkObjectionForm />);

        expect(await screen.findByText('isFetched:true')).toBeInTheDocument();
    });

    describe('application number lookup', () => {
        it('fills the fetched fields after the debounce', async () => {
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            expect(lookupObjectionApplicationApi).not.toHaveBeenCalled();
            await waitFor(() => expect(lookupObjectionApplicationApi).toHaveBeenCalledWith(42, 'corporate', '1234567'), {
                timeout: 2000,
            });
            await waitFor(() => expect(formValues().brand).toBe('Peko'));
            expect(formValues()).toMatchObject({
                trademarkClass: 'Class 9',
                applicationDate: '15-03-2024',
                noticeDate: '',
                applicantName: 'Peko Pvt Ltd',
                applicantAddress: '12 MG Road, Bengaluru',
            });
            expect(screen.getByText('isFetched:true')).toBeInTheDocument();
        });

        it('leaves class and date empty when the vendor omits them', async () => {
            (lookupObjectionApplicationApi as Mock).mockResolvedValue({
                ...lookupResult,
                tm_info: { ...lookupResult.tm_info, class: '', application_date: '' },
            });
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            await waitFor(() => expect(formValues().brand).toBe('Peko'), { timeout: 2000 });
            expect(formValues().trademarkClass).toBe('');
            expect(formValues().applicationDate).toBe('');
        });

        it('shows an error and clears the fields when nothing is found', async () => {
            (lookupObjectionApplicationApi as Mock).mockResolvedValue(null);
            (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            expect(
                await screen.findByText('No application found for this application number.', {}, { timeout: 2000 })
            ).toBeInTheDocument();
            expect(formValues()).toMatchObject({
                brand: '',
                trademarkClass: '',
                applicationDate: '',
                noticeDate: '',
                applicantName: '',
                applicantAddress: '',
            });
            expect(screen.getByText('isFetched:false')).toBeInTheDocument();
        });

        it('clears the fetched fields immediately and skips the lookup for a blank number', async () => {
            (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'clear number' }));

            await waitFor(() => expect(formValues().brand).toBe(''));
            expect(formValues()).toMatchObject({ trademarkClass: '', applicantName: '', applicantAddress: '' });
            expect(screen.getByText('isFetched:false')).toBeInTheDocument();
            await new Promise((resolve) => {
                setTimeout(resolve, 700);
            });
            expect(lookupObjectionApplicationApi).not.toHaveBeenCalled();
        });

        it('only looks up the last number when typed twice quickly', async () => {
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'type number' }));
            fireEvent.click(screen.getByRole('button', { name: 'type number' }));

            await waitFor(() => expect(lookupObjectionApplicationApi).toHaveBeenCalled(), { timeout: 2000 });
            await new Promise((resolve) => {
                setTimeout(resolve, 700);
            });
            expect(lookupObjectionApplicationApi).toHaveBeenCalledTimes(1);
        });
    });

    describe('Next', () => {
        it('does not advance or save when the form is invalid', async () => {
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled());
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft and advances when the form is valid', async () => {
            (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 42,
                userType: 'corporate',
                accessKey: 'govt_trademark_objection',
                applicationId: 7,
                formData: { objectionForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            (useObjectionApplicationData as Mock).mockReturnValue(
                dataValue({ initialValues: validValues, applicationRowId: null })
            );
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('review step', () => {
        const renderReview = () => {
            (useObjectionApplicationData as Mock).mockReturnValue(dataValue({ currentStep: 1, initialValues: validValues }));
            render(<TrademarkObjectionForm />);
        };

        it('renders the review step without the details step or RM card', () => {
            renderReview();

            expect(screen.getByText(`Step 2 of ${OBJECTION_STEP_TITLES.length}: Review & Submit`)).toBeInTheDocument();
            expect(screen.getByTestId('review-step')).toBeInTheDocument();
            expect(screen.getByText('review:Peko')).toBeInTheDocument();
            expect(screen.getByText('authorized:John Doe')).toBeInTheDocument();
            expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
            expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
        });

        it('goes back a step', () => {
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'back' }));

            expect(setCurrentStep).toHaveBeenCalledWith(0);
        });

        it('jumps to the edited step and resets the confirmation', async () => {
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'confirm' }));
            expect(await screen.findByText('confirmed:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'edit' }));

            expect(setCurrentStep).toHaveBeenCalledWith(0);
            expect(await screen.findByText('confirmed:false')).toBeInTheDocument();
        });

        it('submits the filing, shows a success toast and navigates to tracking', async () => {
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitTrademarkFilingApi).toHaveBeenCalledWith(42, 'corporate', 'govt_trademark_objection', validValues, 7);
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Objection application submitted successfully.', variant: 'success' },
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
                            serviceName: 'Trademark Objection',
                            legalBusinessName: 'Peko Pvt Ltd',
                        },
                    },
                }
            );
        });

        it('shows an error toast and stays put when the filing fails', async () => {
            (submitTrademarkFilingApi as Mock).mockResolvedValue(null);
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Unable to submit the objection application. Please try again.', variant: 'error' },
                })
            );
            expect(mockNavigate).not.toHaveBeenCalled();
            expect(screen.getByText('submitting:false')).toBeInTheDocument();
        });

        it('does nothing when the service has no access key', async () => {
            (useObjectionApplicationData as Mock).mockReturnValue(
                dataValue({ currentStep: 1, initialValues: validValues, selectedService: { ...mockService, accessKey: '' } })
            );
            render(<TrademarkObjectionForm />);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(submitTrademarkFilingApi).not.toHaveBeenCalled());
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });
});
