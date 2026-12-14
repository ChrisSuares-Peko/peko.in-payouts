import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { submitGovernmentServiceApplicationApi, submitGstAmendmentFilingApi, VendorDirector } from '../../apis';
import useAmendmentApplicationData from '../../hooks/useAmendmentApplicationData';
import GstAmendmentForm from '../../pages/GstAmendmentForm';
import { GstAmendmentValues, Service } from '../../types';
import { AMENDMENT_STEP_TITLES, EMPTY_AMENDMENT_VALUES } from '../../utils/gstAmendmentForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/useAmendmentApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    submitGstAmendmentFilingApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({
    default: ({ engagementId }: { engagementId: string | null }) => <div data-testid="rm-card">rm:{engagementId}</div>,
}));

vi.mock('../../components/StepProgress', () => ({
    default: ({ currentStep }: { currentStep: number }) => <div data-testid="step-progress">progress:{currentStep}</div>,
}));

const NEW_DIRECTOR: VendorDirector = { first_name: 'Jane', middle_name: 'Q', last_name: 'Smith' };

// Shared vendor-director modal is covered by its own tests — stubbed to expose its props.
vi.mock('../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: function MockAddVendorDirectorModal(props: {
        isOpen: boolean;
        isSaving: boolean;
        relationshipOptions: { label: string; value: string }[];
        onCancel: () => void;
        onSave: (director: VendorDirector) => void;
    }) {
        return (
            <div data-testid="director-modal">
                <span>open:{String(props.isOpen)}</span>
                <span>saving:{String(props.isSaving)}</span>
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

// Step components are presentational — stubbed so this test drives the page's own handlers
// and reads Formik's values back out.
vi.mock('../../components/amendment/AmendmentDetailsStep', () => ({
    default: function MockAmendmentDetailsStep(props: {
        directorOptions: { label: string; value: string }[];
        isLoadingDirectors: boolean;
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
        hsnSearchResults: unknown[];
        isSearchingHsn: boolean;
        onHsnSearch: (term: string) => void;
        isRevocation: boolean;
        userId: number;
        role: string;
        onGstinVerifiedChange: (verified: boolean) => void;
    }) {
        const { values, errors } = useFormikContext<GstAmendmentValues>();
        return (
            <div data-testid="details-step">
                <output data-testid="values">{JSON.stringify(values)}</output>
                <output data-testid="errors">{JSON.stringify(errors)}</output>
                <span>options:{props.directorOptions.map((o) => `${o.value}=${o.label}`).join(',')}</span>
                <span>revocation:{String(props.isRevocation)}</span>
                <span>user:{props.userId}/{props.role}</span>
                <span>searching:{String(props.isSearchingHsn)}</span>
                <span>hsnResults:{props.hsnSearchResults.length}</span>
                <button type="button" onClick={() => props.onSelectDirector('P-2')}>
                    pick director
                </button>
                <button type="button" onClick={() => props.onSelectDirector('missing')}>
                    pick unknown director
                </button>
                <button type="button" onClick={props.onAddDirector}>
                    add director
                </button>
                <button type="button" onClick={() => props.onHsnSearch('wheat')}>
                    search hsn
                </button>
                <button type="button" onClick={() => props.onGstinVerifiedChange(true)}>
                    verify gstin
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/amendment/AmendmentReviewStep', () => ({
    default: (props: {
        values: GstAmendmentValues;
        businessName: string;
        isPreviewConfirmed: boolean;
        onConfirmChange: (checked: boolean) => void;
        onEdit: (step: number) => void;
        onBack: () => void;
        onSubmit: () => void;
        isSubmitting: boolean;
        isRevocation: boolean;
    }) => (
        <div data-testid="review-step">
            <span>review:{props.values.gstin}</span>
            <span>business:{props.businessName}</span>
            <span>confirmed:{String(props.isPreviewConfirmed)}</span>
            <span>submitting:{String(props.isSubmitting)}</span>
            <span>revocation:{String(props.isRevocation)}</span>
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
    name: 'GST Amendment',
    slug: 'gst-amendment',
    accessKey: 'govt_gst_amendment',
    description: 'Amend your GST registration',
    category: 'GST',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 0,
};

const validValues: GstAmendmentValues = {
    ...EMPTY_AMENDMENT_VALUES,
    selectedVendorBusinessId: '555',
    salutation: 'Mr.',
    selectedDirectorId: 'P-1',
    authorizedPerson: 'John Doe',
    gstin: '29ABCDE1234F1Z5',
    amendmentTypes: ['APOB Address Change'],
    reasonForAmendment: 'Moving to a new warehouse',
    additionalPlaceOfAddress: '12 MG Road, Bengaluru',
};

const vendorBusiness = {
    application_id: 555,
    gid: 11,
    business_name: 'Peko Pvt Ltd',
    trade_name: 'Peko',
    constitution: 'Partnership',
};

const directors: VendorDirector[] = [
    { people_id: 'P-1', first_name: 'John', last_name: 'Doe' },
    { people_id: 'P-2', first_name: 'Asha', middle_name: 'K', last_name: 'Rao' },
];
const hsnResults = [{ code: '1001', description: 'Wheat', display: 'HSN - 1001 - Wheat' }];

const mockNavigate = vi.fn();
const setCurrentStep = vi.fn();
const addDirector = vi.fn();
const handleHsnSearch = vi.fn();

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
    initialValues: EMPTY_AMENDMENT_VALUES,
    vendorBusiness,
    isFetchingBusiness: false,
    directors,
    isSavingDirector: false,
    addDirector,
    hsnSearchResults: hsnResults,
    isSearchingHsn: false,
    handleHsnSearch,
    ...overrides,
});

const mockData = (overrides: Record<string, unknown> = {}) =>
    (useAmendmentApplicationData as Mock).mockReturnValue(dataValue(overrides));

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as GstAmendmentValues;
const formErrors = () => JSON.parse(screen.getByTestId('errors').textContent!) as Record<string, string>;

describe('GstAmendmentForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockData();
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (submitGstAmendmentFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        addDirector.mockResolvedValue({ peopleId: 'P-9' });
    });

    it('shows a skeleton while the service is fetching', () => {
        mockData({ isFetchingService: true });

        const { container } = render(<GstAmendmentForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('redirects to explore when there is no selected service', () => {
        mockData({ selectedService: null });

        const { container } = render(<GstAmendmentForm />);

        expect(container).toBeEmptyDOMElement();
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
    });

    it('shows a skeleton until the draft has been checked', () => {
        mockData({ hasCheckedDraft: false });

        const { container } = render(<GstAmendmentForm />);

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
    });

    it('renders the title, step label, progress, details step and RM card on the first step', () => {
        render(<GstAmendmentForm />);

        expect(screen.getByRole('heading', { name: 'GST Amendment - Application' })).toBeInTheDocument();
        expect(screen.getByText(`Step 1 of ${AMENDMENT_STEP_TITLES.length}: Amendment Details`)).toBeInTheDocument();
        expect(screen.getByTestId('step-progress')).toHaveTextContent('progress:0');
        expect(screen.getByTestId('details-step')).toBeInTheDocument();
        expect(screen.getByTestId('rm-card')).toHaveTextContent('rm:ENG-1');
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        expect(screen.queryByTestId('review-step')).not.toBeInTheDocument();
    });

    it('passes director options, HSN state, user and revocation flag to the details step', () => {
        render(<GstAmendmentForm />);

        expect(screen.getByText('options:P-1=John Doe,P-2=Asha K Rao')).toBeInTheDocument();
        expect(screen.getByText('revocation:false')).toBeInTheDocument();
        expect(screen.getByText('user:42/corporate')).toBeInTheDocument();
        expect(screen.getByText('hsnResults:1')).toBeInTheDocument();
        expect(screen.getByText('searching:false')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'search hsn' }));
        expect(handleHsnSearch).toHaveBeenCalledWith('wheat');
    });

    it('flags a revocation service', () => {
        mockData({ selectedService: { ...mockService, name: 'GST Revocation' } });

        render(<GstAmendmentForm />);

        expect(screen.getByText('revocation:true')).toBeInTheDocument();
    });

    it('shows a skeleton in place of the details step while the business loads', () => {
        mockData({ isFetchingBusiness: true });

        const { container } = render(<GstAmendmentForm />);

        expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    });

    describe('authorized person', () => {
        it('stores the picked director id and display name', async () => {
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'pick director' }));

            await waitFor(() => expect(formValues().selectedDirectorId).toBe('P-2'));
            expect(formValues().authorizedPerson).toBe('Asha K Rao');
        });

        it('ignores an unknown director id', async () => {
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'pick unknown director' }));

            await new Promise((resolve) => {
                setTimeout(resolve, 50);
            });
            expect(formValues().selectedDirectorId).toBe('');
            expect(formValues().authorizedPerson).toBe('');
        });

        it('passes relationship options for the business constitution to the modal', () => {
            render(<GstAmendmentForm />);

            expect(screen.getByText('relationships:Partner,Witness')).toBeInTheDocument();
            expect(screen.getByText('open:false')).toBeInTheDocument();
            expect(screen.getByText('saving:false')).toBeInTheDocument();
        });

        it('opens and cancels the add-director modal', async () => {
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'add director' }));
            expect(await screen.findByText('open:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'cancel modal' }));
            expect(await screen.findByText('open:false')).toBeInTheDocument();
        });

        it('saves a new director, selects it and closes the modal', async () => {
            render(<GstAmendmentForm />);
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));
            await screen.findByText('open:true');

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() => expect(formValues().selectedDirectorId).toBe('P-9'));
            expect(addDirector).toHaveBeenCalledWith(NEW_DIRECTOR, '11', 555);
            // NOTE: the saved name drops the middle name ("Jane Smith"), unlike directorDisplayName
            // used for picked directors ("Jane Q Smith").
            expect(formValues().authorizedPerson).toBe('Jane Smith');
            expect(screen.getByText('open:false')).toBeInTheDocument();
        });

        it('shows an error toast and keeps the modal open when saving fails', async () => {
            addDirector.mockResolvedValue({ peopleId: null });
            render(<GstAmendmentForm />);
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));
            await screen.findByText('open:true');

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Unable to add the authorized person. Please try again.', variant: 'error' },
                })
            );
            expect(screen.getByText('open:true')).toBeInTheDocument();
            expect(formValues().selectedDirectorId).toBe('');
        });

        it('does nothing when there is no vendor business', async () => {
            mockData({ vendorBusiness: null });
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await new Promise((resolve) => {
                setTimeout(resolve, 50);
            });
            expect(addDirector).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });

    describe('Next', () => {
        it('shows errors and does not advance or save when the form is invalid', async () => {
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(formErrors().gstin).toBe('Please enter the GSTIN'));
            expect(formErrors().salutation).toBe('Please select a salutation');
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        it('blocks with a toast when the GSTIN has not been verified', async () => {
            mockData({ initialValues: validValues });
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Please enter a GSTIN with Active status before continuing.', variant: 'error' },
                })
            );
            expect(setCurrentStep).not.toHaveBeenCalled();
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });

        it('saves the draft and advances once the GSTIN is verified', async () => {
            mockData({ initialValues: validValues });
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'verify gstin' }));
            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 42,
                userType: 'corporate',
                accessKey: 'govt_gst_amendment',
                applicationId: 7,
                formData: { amendmentForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            mockData({ initialValues: validValues, applicationRowId: null });
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'verify gstin' }));
            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });

        it('requires the additional place of address for a revocation', async () => {
            mockData({
                initialValues: { ...validValues, amendmentTypes: ['Business Activity Change'], additionalPlaceOfAddress: '' },
                selectedService: { ...mockService, name: 'GST Revocation' },
            });
            render(<GstAmendmentForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Next' }));

            await waitFor(() =>
                expect(formErrors().additionalPlaceOfAddress).toBe('Please enter the additional place of address')
            );
            expect(setCurrentStep).not.toHaveBeenCalled();
        });
    });

    describe('review step', () => {
        const renderReview = (overrides: Record<string, unknown> = {}) => {
            mockData({ currentStep: 1, initialValues: validValues, ...overrides });
            render(<GstAmendmentForm />);
        };

        it('renders the review step without the details step, Next button or RM card', () => {
            renderReview();

            expect(screen.getByText(`Step 2 of ${AMENDMENT_STEP_TITLES.length}: Review & Submit`)).toBeInTheDocument();
            expect(screen.getByText('review:29ABCDE1234F1Z5')).toBeInTheDocument();
            expect(screen.getByText('business:Peko Pvt Ltd')).toBeInTheDocument();
            expect(screen.getByText('revocation:false')).toBeInTheDocument();
            expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
            expect(screen.queryByTestId('director-modal')).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
            expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
        });

        it('falls back to the trade name, then blank, for the business name', () => {
            renderReview({ vendorBusiness: { ...vendorBusiness, business_name: '' } });
            expect(screen.getByText('business:Peko')).toBeInTheDocument();
        });

        it('uses a blank business name without a vendor business', () => {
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

        it('submits the filing with the business name, shows a success toast and navigates to tracking', async () => {
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitGstAmendmentFilingApi).toHaveBeenCalledWith(
                42,
                'corporate',
                'govt_gst_amendment',
                { ...validValues, businessName: 'Peko Pvt Ltd' },
                7
            );
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Amendment request submitted successfully.', variant: 'success' },
            });
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                state: {
                    application: {
                        id: 99,
                        applicationId: '555',
                        engagementId: 'ENG-1',
                        status: 'COMPLETED',
                        paymentStatus: 'COMPLETED',
                        createdOn: expect.any(String),
                        serviceName: 'GST Amendment',
                        legalBusinessName: 'Peko Pvt Ltd',
                    },
                },
            });
        });

        it('shows submitting state while the filing is in flight', async () => {
            let resolveFiling: (value: unknown) => void = () => {};
            (submitGstAmendmentFilingApi as Mock).mockReturnValue(
                new Promise((resolve) => {
                    resolveFiling = resolve;
                })
            );
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            expect(await screen.findByText('submitting:true')).toBeInTheDocument();
            resolveFiling({ applicationId: 99 });
            expect(await screen.findByText('submitting:false')).toBeInTheDocument();
        });

        it('shows an error toast and stays put when the filing fails', async () => {
            (submitGstAmendmentFilingApi as Mock).mockResolvedValue(null);
            renderReview();

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Unable to submit the amendment request. Please try again.', variant: 'error' },
                })
            );
            expect(mockNavigate).not.toHaveBeenCalled();
            expect(screen.getByText('submitting:false')).toBeInTheDocument();
        });

        it('does nothing when the service has no access key', async () => {
            renderReview({ selectedService: { ...mockService, accessKey: '' } });

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(submitGstAmendmentFilingApi).not.toHaveBeenCalled());
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });
});
