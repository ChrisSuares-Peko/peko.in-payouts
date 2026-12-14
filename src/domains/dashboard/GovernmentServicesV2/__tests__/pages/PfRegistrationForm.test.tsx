import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { VendorServiceDocument, submitGovernmentServiceApplicationApi } from '../../apis';
import { submitPfFilingApi, uploadPfDocumentApi } from '../../apis/pf';
import usePfApplicationData from '../../hooks/usePfApplicationData';
import PfRegistrationForm from '../../pages/PfRegistrationForm';
import { PfApplicantDetailsValues, Service } from '../../types';
import { EMPTY_PF_VALUES } from '../../utils/pfForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/usePfApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
}));

vi.mock('../../apis/pf', () => ({
    submitPfFilingApi: vi.fn(),
    uploadPfDocumentApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({ default: () => <div data-testid="rm-card" /> }));
vi.mock('../../components/StepProgress', () => ({ default: () => <div data-testid="step-progress" /> }));

// Step components are presentational — stubbed so the test drives the page's own handlers.
vi.mock('../../components/pf/PfFormStep', () => ({
    default: function MockFormStep() {
        const { values } = useFormikContext<PfApplicantDetailsValues>();
        return <output data-testid="values">{JSON.stringify(values)}</output>;
    },
}));

vi.mock('../../components/pf/PfDocumentsStep', () => ({
    default: (props: {
        requiredDocuments: VendorServiceDocument[];
        uploadedDocuments: Record<string, { fileName: string }>;
        onFileSelect: (doc: VendorServiceDocument) => (file: File) => boolean;
        onRemove: (doc: VendorServiceDocument) => void;
    }) => {
        const doc = props.requiredDocuments[0];
        return (
            <div data-testid="documents-step">
                <span>required:{props.requiredDocuments.map((d) => d.doc_name).join('|')}</span>
                <output data-testid="documents">{JSON.stringify(props.uploadedDocuments)}</output>
                <button type="button" onClick={() => props.onFileSelect(doc)(new File(['%PDF'], 'deed.pdf', { type: 'application/pdf' }))}>
                    upload deed
                </button>
                <button type="button" onClick={() => props.onFileSelect(doc)(new File(['x'], 'deed.txt', { type: 'text/plain' }))}>
                    upload text
                </button>
                <button type="button" onClick={() => props.onRemove(doc)}>
                    remove deed
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/pf/PfReviewStep', () => ({
    default: (props: { businessName: string; onBack: () => void; onSubmit: () => void }) => (
        <div data-testid="review-step">
            <span>business:{props.businessName}</span>
            <button type="button" onClick={props.onBack}>
                review back
            </button>
            <button type="button" onClick={props.onSubmit}>
                submit
            </button>
        </div>
    ),
}));

const mockService: Service = {
    id: 40,
    serviceId: 400,
    name: 'PF Registration',
    slug: 'pf-registration',
    accessKey: 'govt_pf',
    description: 'Register for PF',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const validValues: PfApplicantDetailsValues = {
    ...EMPTY_PF_VALUES,
    totalEmployeeCount: '10',
    maleEmployeeCount: '6',
    femaleEmployeeCount: '4',
    natureOfBusiness: 'Manufacturing',
};

const vendorDocuments = [
    { doc_name: 'Trust Deed', document_Nid: 1 },
    { doc_name: 'GST Certificate', document_Nid: 2 },
] as VendorServiceDocument[];

const mockNavigate = vi.fn();
const setCurrentStep = vi.fn();

const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

const mockHook = (overrides: Record<string, unknown> = {}) => {
    (usePfApplicationData as Mock).mockReturnValue({
        userId: 1,
        role: 'corporate',
        navigate: mockNavigate,
        selectedService: mockService,
        isFetchingService: false,
        applicationRowId: 7,
        engagementId: 'ENG-1',
        hasCheckedDraft: true,
        currentStep: 0,
        setCurrentStep,
        initialValues: validValues,
        businessName: 'Acme Trust',
        entityType: 'Trust',
        businessActivityOptions: [],
        isLoadingBusinessActivities: false,
        vendorDocuments,
        isLoadingVendorDocuments: false,
        ...overrides,
    });
};

const continueButton = () => screen.getByRole('button', { name: 'Continue' });

describe('PfRegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (uploadPfDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/deed.pdf' });
        (submitPfFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        mockHook();
    });

    describe('guards', () => {
        it('redirects to explore when there is no service', () => {
            mockHook({ selectedService: null });
            render(<PfRegistrationForm />);
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
        });

        it.each([{ isFetchingService: true }, { hasCheckedDraft: false }])('shows a loader while %o', (state) => {
            mockHook(state);
            render(<PfRegistrationForm />);
            expect(screen.queryByTestId('values')).not.toBeInTheDocument();
            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });

    describe('registration details step', () => {
        it('does not save or advance when the form is invalid', async () => {
            mockHook({ initialValues: { ...validValues, natureOfBusiness: '' } });
            render(<PfRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(screen.getByTestId('values')).toBeInTheDocument());
            await new Promise((resolve) => setTimeout(resolve, 50));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft under pfForm and advances when valid', async () => {
            render(<PfRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_pf',
                applicationId: 7,
                formData: { pfForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            mockHook({ applicationRowId: null });
            render(<PfRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('documents step', () => {
        beforeEach(() => mockHook({ currentStep: 1 }));

        it('shows only the documents the entity type requires', () => {
            render(<PfRegistrationForm />);
            expect(screen.getByText('required:Trust Deed')).toBeInTheDocument();
        });

        it('blocks Continue and names the missing documents', async () => {
            render(<PfRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith(toast('Please upload: Trust Deed', 'error')));
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('uploads a document and then lets Continue through', async () => {
            render(<PfRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));

            await waitFor(() =>
                expect(screen.getByTestId('documents')).toHaveTextContent(
                    JSON.stringify({ '1': { fileName: 'deed.pdf' } })
                )
            );
            expect(uploadPfDocumentApi).toHaveBeenCalledWith(1, 'corporate', 'govt_pf', expect.any(String), 'deed.pdf', 1, 'Trust Deed', 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Document uploaded successfully.', 'success'));

            fireEvent.click(continueButton());

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(2));
            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.currentStep).toBe(2);
        });

        it('clears the slot and shows an error when the upload fails', async () => {
            (uploadPfDocumentApi as Mock).mockResolvedValue(null);
            render(<PfRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload the document. Please try again.', 'error'))
            );
            expect(screen.getByTestId('documents')).toHaveTextContent('{}');
        });

        it('ignores files that are not images or PDFs', () => {
            render(<PfRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'upload text' }));
            expect(uploadPfDocumentApi).not.toHaveBeenCalled();
        });

        it('removes an uploaded document', async () => {
            mockHook({ currentStep: 1, initialValues: { ...validValues, documents: { '1': { docUrl: 'u', fileName: 'f' } } } });
            render(<PfRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'remove deed' }));

            await waitFor(() => expect(screen.getByTestId('documents')).toHaveTextContent('{}'));
        });

        it('goes back to the details step', () => {
            render(<PfRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'Back' }));
            expect(setCurrentStep).toHaveBeenCalledWith(0);
        });
    });

    describe('review step', () => {
        beforeEach(() => mockHook({ currentStep: 2 }));

        it('files the application with the business name and opens tracking', async () => {
            render(<PfRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitPfFilingApi).toHaveBeenCalledWith(1, 'corporate', 'govt_pf', { ...validValues, businessName: 'Acme Trust' }, 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('PF Registration application submitted successfully.', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                state: {
                    application: expect.objectContaining({
                        id: 99,
                        applicationId: null,
                        engagementId: 'ENG-1',
                        status: 'COMPLETED',
                        serviceName: 'PF Registration',
                        legalBusinessName: 'Acme Trust',
                    }),
                },
            });
        });

        it('shows an error and stays on review when filing fails', async () => {
            (submitPfFilingApi as Mock).mockResolvedValue(null);
            render(<PfRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(
                    toast('Unable to submit the PF Registration application. Please try again.', 'error')
                )
            );
            expect(mockNavigate).not.toHaveBeenCalled();
        });

        it('goes back to the documents step', () => {
            render(<PfRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'review back' }));
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });
    });
});
