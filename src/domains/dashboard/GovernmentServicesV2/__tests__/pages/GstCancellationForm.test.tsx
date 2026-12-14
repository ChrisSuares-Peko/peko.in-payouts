import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { VendorDirector, submitGovernmentServiceApplicationApi, submitGstCancellationFilingApi } from '../../apis';
import useCancellationApplicationData from '../../hooks/useCancellationApplicationData';
import GstCancellationForm from '../../pages/GstCancellationForm';
import { GstCancellationValues, Service } from '../../types';
import { CANCELLATION_STEP_TITLES, EMPTY_CANCELLATION_VALUES } from '../../utils/gstCancellationForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/useCancellationApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    submitGstCancellationFilingApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({
    default: ({ engagementId }: { engagementId: string | null }) => <div data-testid="rm-card">rm:{engagementId}</div>,
}));

vi.mock('../../components/StepProgress', () => ({
    default: ({ currentStep }: { currentStep: number }) => <div data-testid="step-progress">progress:{currentStep}</div>,
}));

const NEW_DIRECTOR: VendorDirector = { salutation: 'Ms.', first_name: 'Jane', last_name: 'Roe', pan: 'ABCDE1234F' };

// Step components are presentational — stubbed so this test drives the page's own handlers
// and reads Formik's values back out.
vi.mock('../../components/cancellation/CancellationDetailsStep', () => ({
    default: function MockCancellationDetailsStep(props: {
        directorOptions: { label: string; value: string }[];
        isLoadingDirectors: boolean;
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
        userId: number;
        role: string;
        onVerifiedChange: (verified: boolean) => void;
    }) {
        const { values } = useFormikContext<GstCancellationValues>();
        return (
            <div data-testid="details-step">
                <output data-testid="values">{JSON.stringify(values)}</output>
                <span>options:{props.directorOptions.map((o) => `${o.label}=${o.value}`).join('|')}</span>
                <span>loadingDirectors:{String(props.isLoadingDirectors)}</span>
                <span>
                    user:{props.userId}/{props.role}
                </span>
                <button type="button" onClick={() => props.onSelectDirector('P1')}>
                    select director
                </button>
                <button type="button" onClick={() => props.onSelectDirector('UNKNOWN')}>
                    select unknown director
                </button>
                <button type="button" onClick={props.onAddDirector}>
                    open add director
                </button>
                <button type="button" onClick={() => props.onVerifiedChange(true)}>
                    verify gstin
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: function MockAddVendorDirectorModal(props: {
        isOpen: boolean;
        isSaving: boolean;
        relationshipOptions: { label: string; value: string }[];
        userId?: number;
        role?: string;
        onCancel: () => void;
        onSave: (director: VendorDirector) => void;
    }) {
        return (
            <div data-testid="director-modal">
                <span>modalOpen:{String(props.isOpen)}</span>
                <span>modalSaving:{String(props.isSaving)}</span>
                <span>relationships:{props.relationshipOptions.map((o) => o.value).join(',')}</span>
                <button type="button" onClick={props.onCancel}>
                    cancel modal
                </button>
                <button type="button" onClick={() => props.onSave(NEW_DIRECTOR)}>
                    save director
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/cancellation/CancellationReviewStep', () => ({
    default: function MockCancellationReviewStep(props: {
        values: GstCancellationValues;
        businessName: string;
        isPreviewConfirmed: boolean;
        onConfirmChange: (checked: boolean) => void;
        onEdit: (step: number) => void;
        onBack: () => void;
        onSubmit: () => void;
        isSubmitting: boolean;
    }) {
        return (
            <div data-testid="review-step">
                <span>review:{props.values.gstin}</span>
                <span>business:{props.businessName}</span>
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
        );
    },
}));

// antd's first render is slow on a cold, parallel run — the 5s default flakes.
vi.setConfig({ testTimeout: 30000 });

const mockService: Service = {
    id: 30,
    serviceId: 126,
    name: 'GST Cancellation',
    slug: 'gst-cancellation',
    accessKey: 'govt_gst_cancellation',
    description: 'Cancel a GST registration',
    category: 'GST',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2899,
    govtFee: 0,
};

const validValues: GstCancellationValues = {
    ...EMPTY_CANCELLATION_VALUES,
    selectedVendorBusinessId: '555',
    salutation: 'Mr.',
    gstin: '29ABCDE1234F1Z5',
    selectedDirectorId: 'P1',
    authorizedPerson: 'John Doe',
    reasonForCancellation: 'Business closed permanently',
};

const VENDOR_BUSINESS = {
    application_id: 555,
    gid: 9,
    business_name: 'Peko Pvt Ltd',
    trade_name: 'Peko',
    constitution: 'Proprietorship',
};

const DIRECTORS: VendorDirector[] = [
    { people_id: 'P1', first_name: 'John', last_name: 'Doe' },
    { fullname: 'Mr. Sam Lee' },
];

const mockNavigate = vi.fn();
const setCurrentStep = vi.fn();
const addDirector = vi.fn();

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
    initialValues: EMPTY_CANCELLATION_VALUES,
    vendorBusiness: VENDOR_BUSINESS,
    isFetchingBusiness: false,
    directors: DIRECTORS,
    isSavingDirector: false,
    addDirector,
    ...overrides,
});

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as GstCancellationValues;

const toast = (description: string, variant: 'success' | 'error') => ({
    type: 'api/showToast',
    payload: { description, variant },
});

describe('GstCancellationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useCancellationApplicationData as Mock).mockReturnValue(dataValue());
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (submitGstCancellationFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        addDirector.mockResolvedValue({ peopleId: 'P9', message: 'ok' });
    });

    it('shows a skeleton while the service is fetching', () => {
        (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ isFetchingService: true }));

        const { container } = render(<GstCancellationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('redirects to explore when there is no selected service', () => {
        (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ selectedService: null }));

        const { container } = render(<GstCancellationForm />);

        expect(container).toBeEmptyDOMElement();
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
    });

    it('shows a skeleton until the draft has been checked', () => {
        (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ hasCheckedDraft: false }));

        const { container } = render(<GstCancellationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
    });

    it('renders the title, step label, progress, details step, modal and RM card on the first step', () => {
        render(<GstCancellationForm />);

        expect(screen.getByRole('heading', { name: 'GST Cancellation - Application' })).toBeInTheDocument();
        expect(
            screen.getByText(`Step 1 of ${CANCELLATION_STEP_TITLES.length}: Cancellation Details`)
        ).toBeInTheDocument();
        expect(screen.getByTestId('step-progress')).toHaveTextContent('progress:0');
        expect(screen.getByTestId('details-step')).toBeInTheDocument();
        expect(screen.getByText('user:42/corporate')).toBeInTheDocument();
        expect(screen.getByText('modalOpen:false')).toBeInTheDocument();
        expect(screen.getByTestId('rm-card')).toHaveTextContent('rm:ENG-1');
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        expect(screen.queryByTestId('review-step')).not.toBeInTheDocument();
    });

    it('shows a skeleton in place of the details step while the business loads', () => {
        (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ isFetchingBusiness: true }));

        const { container } = render(<GstCancellationForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        expect(screen.getByTestId('director-modal')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    });

    it('builds director options from the directors list', () => {
        render(<GstCancellationForm />);

        expect(screen.getByText('options:John Doe=P1|Sam Lee=director-1')).toBeInTheDocument();
        expect(screen.getByText('loadingDirectors:false')).toBeInTheDocument();
    });

    it('builds relationship options from the business constitution', () => {
        render(<GstCancellationForm />);

        expect(screen.getByText('relationships:Proprietor,Representative,Witness')).toBeInTheDocument();
    });

    it('has no relationship options without a business', () => {
        (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ vendorBusiness: null }));

        render(<GstCancellationForm />);

        expect(screen.getByText('relationships:')).toBeInTheDocument();
    });

    describe('authorized person', () => {
        it('sets the director id and name when a director is picked', async () => {
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select director' }));

            await waitFor(() => expect(formValues().selectedDirectorId).toBe('P1'));
            expect(formValues().authorizedPerson).toBe('John Doe');
        });

        it('ignores an unknown director id', async () => {
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select unknown director' }));

            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });
            expect(formValues().selectedDirectorId).toBe('');
            expect(formValues().authorizedPerson).toBe('');
        });

        it('opens and closes the add director modal', async () => {
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'open add director' }));
            expect(await screen.findByText('modalOpen:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'cancel modal' }));
            expect(await screen.findByText('modalOpen:false')).toBeInTheDocument();
        });

        it('passes the saving flag to the modal', () => {
            (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ isSavingDirector: true }));

            render(<GstCancellationForm />);

            expect(screen.getByText('modalSaving:true')).toBeInTheDocument();
        });

        it('saves a new director, selects it and closes the modal', async () => {
            render(<GstCancellationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'open add director' }));

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() => expect(formValues().selectedDirectorId).toBe('P9'));
            expect(addDirector).toHaveBeenCalledWith(NEW_DIRECTOR, '9', 555);
            expect(formValues().authorizedPerson).toBe('Jane Roe');
            expect(await screen.findByText('modalOpen:false')).toBeInTheDocument();
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        it.each([
            ['the save fails', null],
            ['no people id comes back', { peopleId: null, message: 'ok' }],
        ])('shows an error and keeps the modal open when %s', async (_label, saved) => {
            addDirector.mockResolvedValue(saved);
            render(<GstCancellationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'open add director' }));

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(
                    toast('Unable to add the authorized person. Please try again.', 'error')
                )
            );
            expect(screen.getByText('modalOpen:true')).toBeInTheDocument();
            expect(formValues().selectedDirectorId).toBe('');
        });

        it('does nothing without a vendor business', async () => {
            (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ vendorBusiness: null }));
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });
            expect(addDirector).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });

    describe('Next', () => {
        it('does not advance or save when the form is invalid', async () => {
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'verify gstin' }));
            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled());
            expect(setCurrentStep).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        // NOTE: selectedVendorBusinessId is required by gstCancellationDetailsSchema but has no input
        // on CancellationDetailsStep — if it was never seeded (no formData.vendor.applicationId on the
        // draft), Next silently does nothing and no error is shown anywhere.
        it('silently blocks Next when the hidden business id is empty', async () => {
            (useCancellationApplicationData as Mock).mockReturnValue(
                dataValue({ initialValues: { ...validValues, selectedVendorBusinessId: '' } })
            );
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'verify gstin' }));
            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await new Promise((resolve) => {
                setTimeout(resolve, 50);
            });
            expect(setCurrentStep).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
            expect(screen.queryByText('Please select the business to cancel')).not.toBeInTheDocument();
        });

        it('blocks with a toast when the GSTIN has not been verified', async () => {
            (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(
                    toast('Please enter a GSTIN with Active status before continuing.', 'error')
                )
            );
            expect(setCurrentStep).not.toHaveBeenCalled();
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });

        it('saves the draft and advances when the form is valid and the GSTIN verified', async () => {
            (useCancellationApplicationData as Mock).mockReturnValue(dataValue({ initialValues: validValues }));
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'verify gstin' }));
            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 42,
                userType: 'corporate',
                accessKey: 'govt_gst_cancellation',
                applicationId: 7,
                formData: { cancellationForm: validValues, currentStep: 1 },
            });
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        it('advances without saving when there is no application row', async () => {
            (useCancellationApplicationData as Mock).mockReturnValue(
                dataValue({ initialValues: validValues, applicationRowId: null })
            );
            render(<GstCancellationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'verify gstin' }));
            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('review step', () => {
        const renderReview = (overrides: Record<string, unknown> = {}) => {
            (useCancellationApplicationData as Mock).mockReturnValue(
                dataValue({ currentStep: 1, initialValues: validValues, ...overrides })
            );
            render(<GstCancellationForm />);
        };

        it('renders the review step without the details step, modal or RM card', () => {
            renderReview();

            expect(screen.getByText(`Step 2 of ${CANCELLATION_STEP_TITLES.length}: Review & Submit`)).toBeInTheDocument();
            expect(screen.getByTestId('step-progress')).toHaveTextContent('progress:1');
            expect(screen.getByText('review:29ABCDE1234F1Z5')).toBeInTheDocument();
            expect(screen.getByText('business:Peko Pvt Ltd')).toBeInTheDocument();
            expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
            expect(screen.queryByTestId('director-modal')).not.toBeInTheDocument();
            expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
        });

        it('falls back to the trade name', () => {
            renderReview({ vendorBusiness: { ...VENDOR_BUSINESS, business_name: '' } });
            expect(screen.getByText('business:Peko')).toBeInTheDocument();
        });

        it('uses an empty business name without a business', () => {
            renderReview({ vendorBusiness: null });
            expect(screen.getByText('business:')).toBeInTheDocument();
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

        it('flags submitting while the filing is in flight', async () => {
            (submitGstCancellationFilingApi as Mock).mockReturnValue(new Promise(() => {}));
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            expect(await screen.findByText('submitting:true')).toBeInTheDocument();
        });

        it('submits the filing with the business name, shows a success toast and navigates to tracking', async () => {
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitGstCancellationFilingApi).toHaveBeenCalledWith(
                42,
                'corporate',
                'govt_gst_cancellation',
                { ...validValues, businessName: 'Peko Pvt Ltd' },
                7
            );
            expect(mockDispatch).toHaveBeenCalledWith(toast('Cancellation request submitted successfully.', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(
                `${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`,
                {
                    state: {
                        application: {
                            id: 99,
                            applicationId: '555',
                            engagementId: 'ENG-1',
                            status: 'COMPLETED',
                            paymentStatus: 'COMPLETED',
                            createdOn: expect.any(String),
                            serviceName: 'GST Cancellation',
                            legalBusinessName: 'Peko Pvt Ltd',
                        },
                    },
                }
            );
        });

        it('shows an error toast and stays put when the filing fails', async () => {
            (submitGstCancellationFilingApi as Mock).mockResolvedValue(null);
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(
                    toast('Unable to submit the cancellation request. Please try again.', 'error')
                )
            );
            expect(mockNavigate).not.toHaveBeenCalled();
            expect(screen.getByText('submitting:false')).toBeInTheDocument();
        });

        it('does nothing when the service has no access key', async () => {
            renderReview({ selectedService: { ...mockService, accessKey: '' } });

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });
            expect(submitGstCancellationFilingApi).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
            expect(screen.getByText('submitting:false')).toBeInTheDocument();
        });
    });
});
