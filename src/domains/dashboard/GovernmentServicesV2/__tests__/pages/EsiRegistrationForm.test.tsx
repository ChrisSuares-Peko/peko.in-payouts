import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { VendorServiceDocument, submitGovernmentServiceApplicationApi } from '../../apis';
import { submitEsiFilingApi, uploadEsiDocumentApi } from '../../apis/esi';
import { EsiDocumentUploadTarget } from '../../components/esi/EsiDocumentsStep';
import useEsiApplicationData from '../../hooks/useEsiApplicationData';
import EsiRegistrationForm from '../../pages/EsiRegistrationForm';
import { EsiApplicantDetailsValues, Service } from '../../types';
import { EMPTY_ESI_VALUES } from '../../utils/esiForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/useEsiApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
}));

vi.mock('../../apis/esi', () => ({
    submitEsiFilingApi: vi.fn(),
    uploadEsiDocumentApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({ default: () => <div data-testid="rm-card" /> }));
vi.mock('../../components/StepProgress', () => ({ default: () => <div data-testid="step-progress" /> }));

// Step components are presentational — stubbed so the test drives the page's own handlers.
vi.mock('../../components/esi/EsiFormStep', () => ({
    default: function MockFormStep() {
        const { values } = useFormikContext<EsiApplicantDetailsValues>();
        return <output data-testid="values">{JSON.stringify(values)}</output>;
    },
}));

vi.mock('../../components/esi/EsiDocumentsStep', () => ({
    default: (props: {
        documents: Record<string, unknown>;
        requiredDocuments: VendorServiceDocument[];
        onFileSelect: (target: EsiDocumentUploadTarget) => (file: File) => boolean;
        onRemove: (key: string) => void;
    }) => {
        const target = { key: '1', documentNid: 1, docName: 'Trust Deed' };
        return (
            <div data-testid="documents-step">
                <span>required:{props.requiredDocuments.map((doc) => doc.doc_name).join('|')}</span>
                <output data-testid="documents">{JSON.stringify(props.documents)}</output>
                <button type="button" onClick={() => props.onFileSelect(target)(new File(['%PDF'], 'deed.pdf', { type: 'application/pdf' }))}>
                    upload deed
                </button>
                <button type="button" onClick={() => props.onFileSelect(target)(new File(['x'], 'deed.txt', { type: 'text/plain' }))}>
                    upload text
                </button>
                <button type="button" onClick={() => props.onRemove('1')}>
                    remove deed
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/esi/EsiReviewStep', () => ({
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
    name: 'ESI Registration',
    slug: 'esi-registration',
    accessKey: 'govt_esi',
    description: 'Register for ESI',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const validValues: EsiApplicantDetailsValues = {
    ...EMPTY_ESI_VALUES,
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
    (useEsiApplicationData as Mock).mockReturnValue({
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

describe('EsiRegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (uploadEsiDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/deed.pdf' });
        (submitEsiFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        mockHook();
    });

    describe('guards', () => {
        it('redirects to explore when there is no service', () => {
            mockHook({ selectedService: null });
            render(<EsiRegistrationForm />);
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
        });

        it.each([{ isFetchingService: true }, { hasCheckedDraft: false }])('shows a loader while %o', (state) => {
            mockHook(state);
            render(<EsiRegistrationForm />);
            expect(screen.queryByTestId('values')).not.toBeInTheDocument();
            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });

    describe('registration details step', () => {
        it('does not save or advance when the form is invalid', async () => {
            mockHook({ initialValues: { ...validValues, maleEmployeeCount: '0' } });
            render(<EsiRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(screen.getByTestId('values')).toBeInTheDocument());
            await new Promise((resolve) => setTimeout(resolve, 50));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft under esiForm and advances when valid', async () => {
            render(<EsiRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_esi',
                applicationId: 7,
                formData: { esiForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            mockHook({ applicationRowId: null });
            render(<EsiRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('documents step', () => {
        beforeEach(() => mockHook({ currentStep: 1 }));

        it('shows only the documents the entity type requires', () => {
            render(<EsiRegistrationForm />);
            expect(screen.getByText('required:Trust Deed')).toBeInTheDocument();
        });

        it('blocks Continue and names the missing documents', async () => {
            render(<EsiRegistrationForm />);

            fireEvent.click(continueButton());

            await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith(toast('Please upload: Trust Deed', 'error')));
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('uploads a document and then lets Continue through', async () => {
            render(<EsiRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));

            await waitFor(() =>
                expect(screen.getByTestId('documents')).toHaveTextContent(
                    JSON.stringify({ '1': { docUrl: 'https://cdn/deed.pdf', fileName: 'deed.pdf' } })
                )
            );
            expect(uploadEsiDocumentApi).toHaveBeenCalledWith(1, 'corporate', 'govt_esi', expect.any(String), 'deed.pdf', 1, 'Trust Deed', 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Document uploaded successfully.', 'success'));

            fireEvent.click(continueButton());

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(2));
            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.currentStep).toBe(2);
        });

        it('clears the slot and shows an error when the upload fails', async () => {
            (uploadEsiDocumentApi as Mock).mockResolvedValue(null);
            render(<EsiRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload the document. Please try again.', 'error'))
            );
            expect(screen.getByTestId('documents')).toHaveTextContent(JSON.stringify({ '1': null }));
        });

        it('ignores files that are not images or PDFs', () => {
            render(<EsiRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'upload text' }));
            expect(uploadEsiDocumentApi).not.toHaveBeenCalled();
        });

        it('removes an uploaded document', async () => {
            mockHook({ currentStep: 1, initialValues: { ...validValues, documents: { '1': { docUrl: 'u', fileName: 'f' } } } });
            render(<EsiRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'remove deed' }));

            await waitFor(() => expect(screen.getByTestId('documents')).toHaveTextContent(JSON.stringify({ '1': null })));
        });

        it('goes back to the details step', () => {
            render(<EsiRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'Back' }));
            expect(setCurrentStep).toHaveBeenCalledWith(0);
        });
    });

    describe('preview step', () => {
        beforeEach(() => mockHook({ currentStep: 2 }));

        it('files the application with the business name and opens tracking', async () => {
            render(<EsiRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitEsiFilingApi).toHaveBeenCalledWith(1, 'corporate', 'govt_esi', { ...validValues, businessName: 'Acme Trust' }, 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('ESI Registration application submitted successfully.', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                state: {
                    application: expect.objectContaining({
                        id: 99,
                        applicationId: null,
                        engagementId: 'ENG-1',
                        status: 'COMPLETED',
                        serviceName: 'ESI Registration',
                        legalBusinessName: 'Acme Trust',
                    }),
                },
            });
        });

        it('shows an error and stays on the preview when filing fails', async () => {
            (submitEsiFilingApi as Mock).mockResolvedValue(null);
            render(<EsiRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(
                    toast('Unable to submit the ESI Registration application. Please try again.', 'error')
                )
            );
            expect(mockNavigate).not.toHaveBeenCalled();
        });

        it('goes back to the documents step', () => {
            render(<EsiRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'review back' }));
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });
    });
});
