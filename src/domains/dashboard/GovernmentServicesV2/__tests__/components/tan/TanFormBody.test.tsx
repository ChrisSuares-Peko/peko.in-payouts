import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { VendorServiceDocument, addVendorDirectorApi, getPeopleKycDocumentsApi, uploadVendorServiceDocumentApi } from '../../../apis';
import { TanDocField, TanDocument } from '../../../components/tan/ContactDetailsStep';
import TanFormBody from '../../../components/tan/TanFormBody';
import useTanFormActions from '../../../hooks/useTanFormActions';
import { Service, TanFormValues } from '../../../types';

const mockDispatch = vi.fn();
const mockHandleNext = vi.fn();
const mockHandleSubmit = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../../apis', () => ({
    addVendorDirectorApi: vi.fn(),
    getPeopleKycDocumentsApi: vi.fn(),
    uploadVendorServiceDocumentApi: vi.fn(),
}));

vi.mock('../../../hooks/useTanFormActions', () => ({ default: vi.fn() }));

vi.mock('../../../components/RelationshipManagerCard', () => ({
    default: ({ engagementId }: { engagementId: string | null }) => <div data-testid="rm-card">rm:{engagementId}</div>,
}));

vi.mock('../../../components/tan/ApplicantDetailsStep', () => ({
    default: (props: {
        personOptions: { label: string; value: string; peopleId: string }[];
        onSelectPerson: (name: string) => void;
        onAddPerson: () => void;
    }) => (
        <div data-testid="applicant-step">
            <span>people:{props.personOptions.map((p) => p.label).join('|')}</span>
            <button type="button" onClick={() => props.onSelectPerson('John Doe')}>
                select john
            </button>
            <button type="button" onClick={() => props.onSelectPerson('Nobody')}>
                select nobody
            </button>
            <button type="button" onClick={props.onAddPerson}>
                add person
            </button>
        </div>
    ),
}));

vi.mock('../../../components/tan/ContactDetailsStep', () => ({
    default: (props: {
        docFields: TanDocField[];
        isLoadingDocFields: boolean;
        documents: Record<string, TanDocument | null>;
        uploadingKey: string | null;
        onFileSelect: (key: string, file: File) => void;
        onRemove: (key: string) => void;
    }) => (
        <div data-testid="documents-step">
            <output data-testid="doc-fields">{JSON.stringify(props.docFields)}</output>
            <output data-testid="documents">{JSON.stringify(props.documents)}</output>
            <span>loading:{String(props.isLoadingDocFields)}</span>
            <span>uploadingKey:{String(props.uploadingKey)}</span>
            <button type="button" onClick={() => props.onFileSelect('31', new File(['deed'], 'deed.pdf'))}>
                upload deed
            </button>
            <button type="button" onClick={() => props.onRemove('31')}>
                remove deed
            </button>
        </div>
    ),
}));

vi.mock('../../../components/tan/ReviewStep', () => ({
    default: (props: { onEdit: () => void; onBack: () => void; onSubmit: () => void; isConfirmed: boolean; onConfirmChange: (c: boolean) => void }) => (
        <div data-testid="review-step">
            <span>confirmed:{String(props.isConfirmed)}</span>
            <button type="button" onClick={() => props.onConfirmChange(true)}>
                confirm
            </button>
            <button type="button" onClick={props.onEdit}>
                edit
            </button>
            <button type="button" onClick={props.onBack}>
                review back
            </button>
            <button type="button" onClick={props.onSubmit}>
                submit
            </button>
        </div>
    ),
}));

vi.mock('../../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: (props: { isOpen: boolean; isSaving: boolean; onSave: (d: object) => void; onCancel: () => void }) => (
        <div data-testid="add-modal">
            <span>open:{String(props.isOpen)}</span>
            <span>saving:{String(props.isSaving)}</span>
            <button type="button" onClick={() => props.onSave({ salutation: 'Ms.', first_name: 'Asha', last_name: 'Rao' })}>
                save person
            </button>
            <button type="button" onClick={() => props.onSave({ first_name: 'Ravi' })}>
                save person without salutation
            </button>
            <button type="button" onClick={props.onCancel}>
                cancel person
            </button>
        </div>
    ),
}));

vi.setConfig({ testTimeout: 30000 });

const mockService: Service = {
    id: 30,
    serviceId: 300,
    name: 'TAN Registration',
    slug: 'tan-registration',
    accessKey: 'govt_tan',
    description: 'Register for TAN',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const values: TanFormValues = { salutation: 'Mr.', authorizedPerson: '', dscAvailable: 'Yes' };
const apiPeople = [{ label: 'John Doe', value: 'John Doe', peopleId: 'P-1' }];
const vendorDocuments = [
    { doc_name: 'Partnership Deed', document_Nid: 31 },
    { doc_name: 'Trust Deed', document_Nid: 32 },
] as VendorServiceDocument[];

const setFieldValue = vi.fn();
const setCurrentStep = vi.fn();
const goBack = vi.fn();
const mockNavigate = vi.fn();

// A user role, not an ARIA role — kept in a variable so jsx-a11y/aria-role doesn't flag the prop.
const USER_ROLE = 'corporate';

type Props = Parameters<typeof TanFormBody>[0];

const renderBody = (overrides: Partial<Props> = {}) =>
    render(
        <TanFormBody
            values={values}
            setFieldValue={setFieldValue}
            validateForm={vi.fn()}
            setTouched={vi.fn()}
            setErrors={vi.fn()}
            userId={1}
            role={USER_ROLE}
            selectedService={mockService}
            applicationRowId={7}
            engagementId="ENG-1"
            vendorGid="GID-1"
            vendorApplicationId="APP-1"
            businessContext={{ businessName: 'Peko', entityType: 'Partnership', address: 'Addr' }}
            apiPeople={apiPeople}
            isLoadingPeople={false}
            vendorDocuments={vendorDocuments}
            isLoadingVendorDocuments={false}
            currentStep={0}
            setCurrentStep={setCurrentStep}
            navigate={mockNavigate}
            goBack={goBack}
            {...overrides}
        />
    );

const lastActionsArgs = () => (useTanFormActions as Mock).mock.calls.at(-1)![0];
const docFields = () => JSON.parse(screen.getByTestId('doc-fields').textContent!) as TanDocField[];
const documents = () => JSON.parse(screen.getByTestId('documents').textContent!) as Record<string, TanDocument | null>;

describe('TanFormBody', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'log').mockImplementation(() => {});
        (useTanFormActions as Mock).mockReturnValue({
            isSubmitting: false,
            handleNext: mockHandleNext,
            handleSubmit: mockHandleSubmit,
        });
        (getPeopleKycDocumentsApi as Mock).mockResolvedValue([]);
        (uploadVendorServiceDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/deed.pdf' });
        (addVendorDirectorApi as Mock).mockResolvedValue({ peopleId: 'P-9', message: 'Director added successfully' });
    });

    describe('application details step', () => {
        it('renders the applicant step and RM card', () => {
            renderBody();

            expect(screen.getByTestId('applicant-step')).toHaveTextContent('people:John Doe');
            expect(screen.getByTestId('rm-card')).toHaveTextContent('rm:ENG-1');
            expect(screen.queryByTestId('documents-step')).not.toBeInTheDocument();
        });

        it('sets the person name and resolves their people id', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'select john' }));

            expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'John Doe');
            expect(lastActionsArgs().authorizedPersonId).toBe('P-1');
        });

        it('clears the people id when the person is not in the list', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'select nobody' }));

            expect(lastActionsArgs().authorizedPersonId).toBe('');
        });

        it('resolves the people id for a resumed draft from the saved name', () => {
            renderBody({ values: { ...values, authorizedPerson: 'John Doe' } });

            expect(lastActionsArgs().authorizedPersonId).toBe('P-1');
        });

        it('Back on the first step leaves the form', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'Back' }));

            expect(goBack).toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('Continue calls handleNext', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            expect(mockHandleNext).toHaveBeenCalled();
        });
    });

    describe('adding a person', () => {
        it('opens and closes the modal', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'add person' }));
            expect(screen.getByText('open:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'cancel person' }));
            expect(screen.getByText('open:false')).toBeInTheDocument();
        });

        it('saves the person with the vendor, selects them and closes the modal', async () => {
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'add person' }));

            fireEvent.click(screen.getByRole('button', { name: 'save person' }));

            await waitFor(() => expect(screen.getByText('open:false')).toBeInTheDocument());
            expect(addVendorDirectorApi).toHaveBeenCalledWith(1, 'corporate', {
                salutation: 'Ms.',
                first_name: 'Asha',
                last_name: 'Rao',
                gid: 'GID-1',
                application_id: 'APP-1',
            });
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Director added successfully', variant: 'success' },
            });
            expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Asha Rao');
            expect(setFieldValue).toHaveBeenCalledWith('salutation', 'Ms.');
            expect(screen.getByTestId('applicant-step')).toHaveTextContent('people:John Doe|Asha Rao');
            expect(lastActionsArgs().authorizedPersonId).toBe('P-9');
            expect(screen.getByText('saving:false')).toBeInTheDocument();
        });

        it('does not set a salutation when the person has none', async () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'save person without salutation' }));

            await waitFor(() => expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Ravi'));
            expect(setFieldValue).not.toHaveBeenCalledWith('salutation', expect.anything());
        });

        it('keeps the modal open and shows an error when the vendor rejects the person', async () => {
            (addVendorDirectorApi as Mock).mockResolvedValue(null);
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'add person' }));

            fireEvent.click(screen.getByRole('button', { name: 'save person' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Failed to add director. Please try again.', variant: 'error' },
                })
            );
            expect(screen.getByText('open:true')).toBeInTheDocument();
            expect(screen.getByText('saving:false')).toBeInTheDocument();
            expect(setFieldValue).not.toHaveBeenCalled();
        });

        it('adds the person locally without a vendor call when the vendor ids are missing', async () => {
            renderBody({ vendorGid: null });

            fireEvent.click(screen.getByRole('button', { name: 'save person' }));

            await waitFor(() => expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Asha Rao'));
            expect(addVendorDirectorApi).not.toHaveBeenCalled();
            expect(lastActionsArgs().authorizedPersonId).toBe('');
        });
    });

    describe('documents step', () => {
        it('fetches the authorized person KYC documents as optional fields alongside required business documents', async () => {
            (getPeopleKycDocumentsApi as Mock).mockResolvedValue([
                { doc_name: 'PAN Card', doc_type: 'pdf', mandatory: 1, document_Nid: 11 },
            ]);

            renderBody({ currentStep: 1, values: { ...values, authorizedPerson: 'John Doe' } });

            await waitFor(() => expect(docFields()).toHaveLength(2));
            expect(getPeopleKycDocumentsApi).toHaveBeenCalledWith(1, 'corporate', 'P-1');
            expect(docFields()).toEqual([
                { key: '11', label: 'PAN Card', required: false, documentNid: 11 },
                { key: '31', label: 'Partnership Deed', required: true, documentNid: 31 },
            ]);
        });

        it('skips the KYC fetch when no person is resolved', () => {
            renderBody({ currentStep: 1 });

            expect(getPeopleKycDocumentsApi).not.toHaveBeenCalled();
            expect(docFields()).toEqual([{ key: '31', label: 'Partnership Deed', required: true, documentNid: 31 }]);
        });

        it('requires no business documents for a proprietorship', () => {
            renderBody({ currentStep: 1, businessContext: { businessName: 'P', entityType: 'Proprietorship', address: '' } });

            expect(docFields()).toEqual([]);
        });

        it('shows loading while vendor documents load', () => {
            renderBody({ currentStep: 1, isLoadingVendorDocuments: true });

            expect(screen.getByText('loading:true')).toBeInTheDocument();
        });

        it('blocks Continue with a toast listing missing required documents', () => {
            renderBody({ currentStep: 1 });

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Please upload: Partnership Deed', variant: 'error' },
            });
            expect(mockHandleNext).not.toHaveBeenCalled();
        });

        it('uploads a document to the vendor and lets Continue through once required ones are in', async () => {
            renderBody({ currentStep: 1 });

            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));

            await waitFor(() => expect(documents()['31']).toMatchObject({ fileName: 'deed.pdf', fileUrl: 'https://cdn/deed.pdf' }));
            expect(uploadVendorServiceDocumentApi).toHaveBeenCalledWith(
                1,
                'corporate',
                'govt_tan',
                7,
                31,
                'Partnership Deed',
                expect.any(String),
                'deed.pdf',
                'kyc'
            );
            expect(screen.getByText('uploadingKey:null')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
            expect(mockHandleNext).toHaveBeenCalled();
        });

        it('shows an error and leaves the slot empty when the upload fails', async () => {
            (uploadVendorServiceDocumentApi as Mock).mockResolvedValue({ fileUrl: null });
            renderBody({ currentStep: 1 });

            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Unable to upload this document. Please try again.', variant: 'error' },
                })
            );
            expect(documents()['31']).toBeUndefined();
            expect(screen.getByText('uploadingKey:null')).toBeInTheDocument();
        });

        it('clears a removed document so Continue is blocked again', async () => {
            renderBody({ currentStep: 1 });
            fireEvent.click(screen.getByRole('button', { name: 'upload deed' }));
            await waitFor(() => expect(documents()['31']).toBeTruthy());

            fireEvent.click(screen.getByRole('button', { name: 'remove deed' }));
            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            expect(documents()['31']).toBeNull();
            expect(mockHandleNext).not.toHaveBeenCalled();
        });

        it('Back goes to the previous step', () => {
            renderBody({ currentStep: 1 });

            fireEvent.click(screen.getByRole('button', { name: 'Back' }));

            expect(setCurrentStep).toHaveBeenCalledWith(0);
            expect(goBack).not.toHaveBeenCalled();
        });
    });

    describe('review step', () => {
        it('renders the review step without the form card or RM card', () => {
            renderBody({ currentStep: 2 });

            expect(screen.getByTestId('review-step')).toBeInTheDocument();
            expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
        });

        it('wires confirm, edit, back and submit', () => {
            renderBody({ currentStep: 2 });

            fireEvent.click(screen.getByRole('button', { name: 'confirm' }));
            expect(screen.getByText('confirmed:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'edit' }));
            expect(setCurrentStep).toHaveBeenCalledWith(0);

            fireEvent.click(screen.getByRole('button', { name: 'review back' }));
            expect(setCurrentStep).toHaveBeenCalledWith(1);

            fireEvent.click(screen.getByRole('button', { name: 'submit' }));
            expect(mockHandleSubmit).toHaveBeenCalled();
        });
    });

    it('passes the merged people list and context to the form actions', () => {
        renderBody();

        expect(lastActionsArgs()).toMatchObject({
            allPeople: apiPeople,
            userId: 1,
            role: 'corporate',
            selectedService: mockService,
            applicationRowId: 7,
            currentStep: 0,
        });
    });
});
