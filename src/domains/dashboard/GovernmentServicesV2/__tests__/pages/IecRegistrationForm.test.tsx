import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import {
    PeopleKycDocument,
    VendorBusiness,
    VendorServiceDocument,
    submitGovernmentServiceApplicationApi,
    uploadVendorServiceDocumentApi,
} from '../../apis';
import { submitIecFilingApi } from '../../apis/iec';
import useIecApplicationData from '../../hooks/useIecApplicationData';
import IecRegistrationForm from '../../pages/IecRegistrationForm';
import { IecApplicantDetailsValues, Service } from '../../types';
import { EMPTY_IEC_VALUES, IEC_STEP_TITLES } from '../../utils/iecForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../hooks/useIecApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    uploadVendorServiceDocumentApi: vi.fn(),
}));

vi.mock('../../apis/iec', () => ({
    submitIecFilingApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({
    default: ({ engagementId }: { engagementId: string | null }) => <div data-testid="rm-card">rm:{engagementId}</div>,
}));

vi.mock('../../components/StepProgress', () => ({
    default: ({ currentStep }: { currentStep: number }) => <div data-testid="step-progress">progress:{currentStep}</div>,
}));

// Step components are presentational — stubbed so this test drives the page's own handlers
// and reads Formik's values back out.
vi.mock('../../components/iec/IecApplicationDetailsStep', () => ({
    default: function MockDetailsStep(props: {
        businesses: VendorBusiness[];
        businessOptions: { label: string; value: string }[];
        directorOptions: { label: string; value: string }[];
        onSelectBusiness: (b: VendorBusiness | undefined) => void;
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
    }) {
        const { values } = useFormikContext<IecApplicantDetailsValues>();
        return (
            <div data-testid="details-step">
                <output data-testid="values">{JSON.stringify(values)}</output>
                <span>businessOptions:{JSON.stringify(props.businessOptions)}</span>
                <span>directorOptions:{JSON.stringify(props.directorOptions)}</span>
                <button type="button" onClick={() => props.onSelectBusiness(props.businesses[1])}>
                    select business
                </button>
                <button type="button" onClick={() => props.onSelectBusiness(undefined)}>
                    select no business
                </button>
                <button type="button" onClick={() => props.onSelectDirector('P-1')}>
                    select director
                </button>
                <button type="button" onClick={() => props.onSelectDirector('missing')}>
                    select missing director
                </button>
                <button type="button" onClick={props.onAddDirector}>
                    add director
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/iec/IecDocumentsStep', () => ({
    default: (props: {
        vendorDocuments: VendorServiceDocument[];
        documentErrors: Record<string, string>;
        onFileSelect: (doc: VendorServiceDocument, file: File) => void;
        onRemove: (doc: VendorServiceDocument) => void;
    }) => (
        <div data-testid="documents-step">
            <output data-testid="document-errors">{JSON.stringify(props.documentErrors)}</output>
            <button type="button" onClick={() => props.onFileSelect(props.vendorDocuments[1], new File(['bill'], 'bill.pdf'))}>
                upload utility bill
            </button>
            <button type="button" onClick={() => props.onRemove(props.vendorDocuments[0])}>
                remove trust deed
            </button>
        </div>
    ),
}));

vi.mock('../../components/iec/IecKycDocumentsStep', () => ({
    default: (props: {
        kycDocFields: PeopleKycDocument[];
        onFileSelect: (doc: PeopleKycDocument, file: File) => void;
        onRemove: (doc: PeopleKycDocument) => void;
    }) => (
        <div data-testid="kyc-step">
            <button type="button" onClick={() => props.onFileSelect(props.kycDocFields[0], new File(['pan'], 'pan.pdf'))}>
                upload pan
            </button>
            <button type="button" onClick={() => props.onRemove(props.kycDocFields[0])}>
                remove pan
            </button>
        </div>
    ),
}));

vi.mock('../../components/iec/IecReviewStep', () => ({
    default: (props: {
        businessName: string;
        authorizedPersonLabel: string;
        documents: { label: string; fileName: string }[];
        kycDocuments: { label: string; fileName: string }[];
        isPreviewConfirmed: boolean;
        onConfirmChange: (c: boolean) => void;
        onEdit: (step: number) => void;
        onBack: () => void;
        onFileApplication: () => void;
    }) => (
        <div data-testid="review-step">
            <span>business:{props.businessName}</span>
            <span>person:{props.authorizedPersonLabel}</span>
            <output data-testid="review-documents">{JSON.stringify(props.documents)}</output>
            <output data-testid="review-kyc">{JSON.stringify(props.kycDocuments)}</output>
            <span>confirmed:{String(props.isPreviewConfirmed)}</span>
            <button type="button" onClick={() => props.onConfirmChange(true)}>
                confirm
            </button>
            <button type="button" onClick={() => props.onEdit(0)}>
                edit
            </button>
            <button type="button" onClick={props.onBack}>
                review back
            </button>
            <button type="button" onClick={props.onFileApplication}>
                file application
            </button>
        </div>
    ),
}));

vi.mock('../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: (props: {
        isOpen: boolean;
        relationshipOptions: { label: string; value: string }[];
        onSave: (d: object) => void;
        onCancel: () => void;
    }) => (
        <div data-testid="add-modal">
            <span>open:{String(props.isOpen)}</span>
            <span>relationships:{props.relationshipOptions.length}</span>
            <button type="button" onClick={() => props.onSave({ first_name: 'Asha', last_name: 'Rao' })}>
                save director
            </button>
            <button type="button" onClick={props.onCancel}>
                cancel director
            </button>
        </div>
    ),
}));

vi.setConfig({ testTimeout: 30000 });

const mockService: Service = {
    id: 11,
    serviceId: 110,
    name: 'Import Export Code',
    slug: 'import-export-code',
    accessKey: 'govt_iec',
    description: 'Get your IEC',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 500,
};

const businesses = [
    { application_id: 555, business_name: 'Peko Pvt Ltd', constitution: 'Private Limited Company' },
    { application_id: 556, business_name: 'Other Co', constitution: 'Trust' },
] as VendorBusiness[];

const directors = [{ people_id: 'P-1', first_name: 'John', last_name: 'Doe' }];

const doc = (doc_name: string, document_Nid: number) => ({ doc_name, document_Nid }) as VendorServiceDocument;
// Trust needs Trust Deed + any one Business Place Proof (+ Bank Proof, which the vendor didn't send here).
const vendorDocuments = [doc('Trust Deed', 1), doc('Utility Bill', 2), doc('Rental Agreement', 3)];
const kycDocFields = [{ doc_name: 'PAN Card', doc_type: 'pdf', mandatory: 1, document_Nid: 11 }];

const validValues: IecApplicantDetailsValues = {
    ...EMPTY_IEC_VALUES,
    businessApplicationId: '556',
    salutation: 'Mr.',
    entityType: 'Trust',
    authorizedPersonId: 'P-1',
    authorizedPerson: 'John Doe',
    preferredSectors: ['Import', 'Export'],
    importDetails: ['Rice', 'Consulting'],
    exportDetails: ['Tea'],
};

const mockNavigate = vi.fn();
const setCurrentStep = vi.fn();
const setBusinessName = vi.fn();
const loadDirectors = vi.fn();
const addDirector = vi.fn();
const setUploadedDocuments = vi.fn();
const setUploadedKycDocuments = vi.fn();
const loadKycDocuments = vi.fn();

const dataValue = (overrides: Record<string, unknown> = {}) => ({
    userId: 42,
    role: 'corporate',
    navigate: mockNavigate,
    selectedService: mockService,
    isFetchingService: false,
    applicationRowId: 7,
    gid: 'GID-1',
    engagementId: 'ENG-1',
    hasCheckedDraft: true,
    currentStep: 0,
    setCurrentStep,
    initialValues: EMPTY_IEC_VALUES,
    businessName: 'Other Co',
    setBusinessName,
    businesses,
    isLoadingBusinesses: false,
    importExportOptions: [],
    isLoadingImportExportOptions: false,
    iecGoods: ['Rice', 'Tea'],
    iecServices: ['Consulting'],
    directors,
    isLoadingDirectors: false,
    isSavingDirector: false,
    loadDirectors,
    addDirector,
    vendorDocuments,
    isLoadingDocuments: false,
    uploadedDocuments: {},
    setUploadedDocuments,
    kycDocFields,
    isLoadingKycDocFields: false,
    uploadedKycDocuments: {},
    setUploadedKycDocuments,
    loadKycDocuments,
    ...overrides,
});

const useData = (overrides: Record<string, unknown> = {}) =>
    (useIecApplicationData as Mock).mockReturnValue(dataValue(overrides));

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as IecApplicantDetailsValues;
const documentErrors = () => JSON.parse(screen.getByTestId('document-errors').textContent!) as Record<string, string>;
const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

// Applies a captured functional state update to a starting value.
const applyUpdate = (setter: Mock, prev: object) => setter.mock.calls.at(-1)![0](prev);

describe('IecRegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useData();
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (uploadVendorServiceDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/file.pdf' });
        (submitIecFilingApi as Mock).mockResolvedValue({ applicationId: 99, message: 'Filed!' });
        addDirector.mockResolvedValue({ peopleId: 'P-9' });
    });

    describe('loading and guards', () => {
        it('shows a skeleton while the service is fetching', () => {
            useData({ isFetchingService: true });

            const { container } = render(<IecRegistrationForm />);

            expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
            expect(mockNavigate).not.toHaveBeenCalled();
        });

        it('redirects to explore when there is no selected service', () => {
            useData({ selectedService: null });

            const { container } = render(<IecRegistrationForm />);

            expect(container).toBeEmptyDOMElement();
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
        });

        it('shows a skeleton until the draft has been checked', () => {
            useData({ hasCheckedDraft: false });

            const { container } = render(<IecRegistrationForm />);

            expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
            expect(screen.queryByTestId('details-step')).not.toBeInTheDocument();
        });
    });

    describe('application details step', () => {
        it('renders the title, step label, options and RM card', () => {
            render(<IecRegistrationForm />);

            expect(screen.getByRole('heading', { name: 'Import Export Code' })).toBeInTheDocument();
            expect(screen.getByText(`Step 1 of ${IEC_STEP_TITLES.length}: Application Details`)).toBeInTheDocument();
            expect(screen.getByTestId('step-progress')).toHaveTextContent('progress:0');
            expect(screen.getByTestId('rm-card')).toHaveTextContent('rm:ENG-1');
            expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
            expect(
                screen.getByText(
                    `businessOptions:${JSON.stringify([
                        { label: 'Peko Pvt Ltd', value: '555' },
                        { label: 'Other Co', value: '556' },
                    ])}`
                )
            ).toBeInTheDocument();
            expect(
                screen.getByText(`directorOptions:${JSON.stringify([{ label: 'John Doe', value: 'P-1' }])}`)
            ).toBeInTheDocument();
        });

        it('does not load KYC documents on the first step', () => {
            useData({ initialValues: validValues });

            render(<IecRegistrationForm />);

            expect(loadKycDocuments).not.toHaveBeenCalled();
        });

        it('prefills the entity type, clears the person and loads directors when a business is picked', async () => {
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select business' }));

            await waitFor(() => expect(formValues().authorizedPersonId).toBe(''));
            expect(formValues()).toMatchObject({ entityType: 'Trust', authorizedPerson: '' });
            expect(setBusinessName).toHaveBeenCalledWith('Other Co');
            expect(loadDirectors).toHaveBeenCalledWith(556);
        });

        it('ignores an empty business selection', () => {
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select no business' }));

            expect(setBusinessName).not.toHaveBeenCalled();
            expect(loadDirectors).not.toHaveBeenCalled();
        });

        it('sets the person id and display name when a director is picked', async () => {
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select director' }));

            await waitFor(() => expect(formValues().authorizedPerson).toBe('John Doe'));
            expect(formValues().authorizedPersonId).toBe('P-1');
        });

        it('clears the display name for an unknown director', async () => {
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'select missing director' }));

            await waitFor(() => expect(formValues().authorizedPersonId).toBe('missing'));
            expect(formValues().authorizedPerson).toBe('');
        });

        it('does not save or advance when the details are invalid', async () => {
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            await waitFor(() => expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled());
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft and advances when the details are valid', async () => {
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 42,
                userType: 'corporate',
                accessKey: 'govt_iec',
                applicationId: 7,
                formData: { iecForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            useData({ initialValues: validValues, applicationRowId: null });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });
    });

    describe('adding a director', () => {
        it('opens the modal with relationship options for the entity type and closes on cancel', () => {
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'add director' }));
            expect(screen.getByText('open:true')).toBeInTheDocument();
            expect(screen.getByText(/relationships:[1-9]/)).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'cancel director' }));
            expect(screen.getByText('open:false')).toBeInTheDocument();
        });

        it('asks for a business first when none is selected', async () => {
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Please select a business first.', 'warning'))
            );
            expect(addDirector).not.toHaveBeenCalled();
        });

        it('asks for a business first when there is no gid', async () => {
            useData({ initialValues: validValues, gid: null });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Please select a business first.', 'warning'))
            );
        });

        it('shows an error when the director cannot be added', async () => {
            addDirector.mockResolvedValue(null);
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to add the director. Please try again.', 'error'))
            );
            expect(screen.getByText('open:true')).toBeInTheDocument();
        });

        it('adds the director, selects them and closes the modal', async () => {
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() => expect(formValues().authorizedPersonId).toBe('P-9'));
            expect(addDirector).toHaveBeenCalledWith({ first_name: 'Asha', last_name: 'Rao' }, 'GID-1', '556');
            expect(formValues().authorizedPerson).toBe('Asha Rao');
            expect(mockDispatch).toHaveBeenCalledWith(toast('Director added successfully.', 'success'));
            expect(screen.getByText('open:false')).toBeInTheDocument();
        });

        it('keeps the current person when the vendor returns no people id', async () => {
            addDirector.mockResolvedValue({ peopleId: null });
            useData({ initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith(toast('Director added successfully.', 'success')));
            expect(formValues().authorizedPersonId).toBe('P-1');
        });
    });

    describe('documents step', () => {
        it('loads KYC documents for the resumed authorized person', () => {
            useData({ currentStep: 1, initialValues: validValues });

            render(<IecRegistrationForm />);

            expect(loadKycDocuments).toHaveBeenCalledWith('P-1');
        });

        it('blocks Continue and flags every missing group with an info toast', async () => {
            useData({
                currentStep: 1,
                initialValues: validValues,
                uploadedDocuments: { 1: { fileUrl: 'u', fileName: 'deed.pdf', docName: 'Trust Deed' } },
            });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            await waitFor(() =>
                expect(documentErrors()).toEqual({
                    2: 'Please upload any one: Utility Bill, Rental Agreement',
                    3: 'Please upload any one: Utility Bill, Rental Agreement',
                })
            );
            expect(mockDispatch).toHaveBeenCalledWith(
                toast(
                    'Your information has been successfully saved. Please upload the required documents to proceed with filing.',
                    'info'
                )
            );
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('uses a single-document message for a group with one option', async () => {
            useData({ currentStep: 1, initialValues: validValues, uploadedDocuments: { 2: { fileName: 'bill.pdf' } } });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            await waitFor(() => expect(documentErrors()).toEqual({ 1: 'Please upload Trust Deed' }));
        });

        it('saves and advances once one option of every group is uploaded', async () => {
            useData({
                currentStep: 1,
                initialValues: validValues,
                uploadedDocuments: { 1: { fileName: 'deed.pdf' }, 3: { fileName: 'rent.pdf' } },
            });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(2));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith(
                expect.objectContaining({ formData: { iecForm: validValues, currentStep: 2 } })
            );
        });

        it('uploads a document, records it and clears the errors of its whole group', async () => {
            useData({ currentStep: 1, initialValues: validValues, uploadedDocuments: { 1: { fileName: 'deed.pdf' } } });
            render(<IecRegistrationForm />);
            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
            await waitFor(() => expect(Object.keys(documentErrors())).toEqual(['2', '3']));

            fireEvent.click(screen.getByRole('button', { name: 'upload utility bill' }));

            await waitFor(() => expect(documentErrors()).toEqual({}));
            expect(uploadVendorServiceDocumentApi).toHaveBeenCalledWith(
                42,
                'corporate',
                'govt_iec',
                7,
                2,
                'Utility Bill',
                expect.any(String),
                'bill.pdf'
            );
            expect(applyUpdate(setUploadedDocuments, { 1: 'kept' })).toEqual({
                1: 'kept',
                2: { fileUrl: 'https://cdn/file.pdf', fileName: 'bill.pdf', docName: 'Utility Bill' },
            });
            expect(mockDispatch).toHaveBeenCalledWith(toast('Utility Bill uploaded successfully.', 'success'));
        });

        it('shows an error toast when a document upload fails', async () => {
            (uploadVendorServiceDocumentApi as Mock).mockResolvedValue(null);
            useData({ currentStep: 1, initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload utility bill' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload Utility Bill. Please try again.', 'error'))
            );
            expect(setUploadedDocuments).not.toHaveBeenCalled();
        });

        it('does not upload without an application row', () => {
            useData({ currentStep: 1, initialValues: validValues, applicationRowId: null });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload utility bill' }));

            expect(uploadVendorServiceDocumentApi).not.toHaveBeenCalled();
        });

        it('removes an uploaded document', () => {
            useData({ currentStep: 1, initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'remove trust deed' }));

            expect(applyUpdate(setUploadedDocuments, { 1: 'a', 2: 'b' })).toEqual({ 2: 'b' });
        });

        it('uploads a KYC document with the kyc source', async () => {
            useData({ currentStep: 1, initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload pan' }));

            await waitFor(() => expect(setUploadedKycDocuments).toHaveBeenCalled());
            expect(uploadVendorServiceDocumentApi).toHaveBeenCalledWith(
                42,
                'corporate',
                'govt_iec',
                7,
                11,
                'PAN Card',
                expect.any(String),
                'pan.pdf',
                'kyc'
            );
            expect(applyUpdate(setUploadedKycDocuments, {})).toEqual({
                11: { fileUrl: 'https://cdn/file.pdf', fileName: 'pan.pdf', docName: 'PAN Card' },
            });
            expect(mockDispatch).toHaveBeenCalledWith(toast('PAN Card uploaded successfully.', 'success'));
        });

        it('shows an error toast when a KYC upload fails', async () => {
            (uploadVendorServiceDocumentApi as Mock).mockResolvedValue(null);
            useData({ currentStep: 1, initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'upload pan' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload PAN Card. Please try again.', 'error'))
            );
        });

        it('removes an uploaded KYC document', () => {
            useData({ currentStep: 1, initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'remove pan' }));

            expect(applyUpdate(setUploadedKycDocuments, { 11: 'a', 12: 'b' })).toEqual({ 12: 'b' });
        });

        it('Back goes to the previous step', () => {
            useData({ currentStep: 1, initialValues: validValues });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'Back' }));

            expect(setCurrentStep).toHaveBeenCalledWith(0);
        });
    });

    describe('review step', () => {
        const reviewData = {
            currentStep: 2,
            initialValues: validValues,
            uploadedDocuments: {
                1: { fileUrl: 'u1', fileName: 'deed.pdf', docName: 'Trust Deed' },
                3: { fileUrl: 'u3', fileName: 'rent.pdf', docName: 'Rental Agreement' },
            },
            uploadedKycDocuments: { 11: { fileUrl: 'k', fileName: 'pan.pdf', docName: 'PAN Card' } },
        };

        it('shows only uploaded documents in the preview and hides the RM card', () => {
            useData(reviewData);

            render(<IecRegistrationForm />);

            expect(screen.getByText('business:Other Co')).toBeInTheDocument();
            expect(screen.getByText('person:John Doe')).toBeInTheDocument();
            expect(JSON.parse(screen.getByTestId('review-documents').textContent!)).toEqual([
                { label: 'Trust Deed', fileName: 'deed.pdf' },
                { label: 'Rental Agreement', fileName: 'rent.pdf' },
            ]);
            expect(JSON.parse(screen.getByTestId('review-kyc').textContent!)).toEqual([
                { label: 'PAN Card', fileName: 'pan.pdf' },
            ]);
            expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
        });

        it('resets the confirmation when editing a step', () => {
            useData(reviewData);
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'confirm' }));
            expect(screen.getByText('confirmed:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'edit' }));
            expect(setCurrentStep).toHaveBeenCalledWith(0);
            expect(screen.getByText('confirmed:false')).toBeInTheDocument();
        });

        it('goes back a step', () => {
            useData(reviewData);
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'review back' }));

            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });

        it('files the application with goods and services split apart', async () => {
            useData(reviewData);
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'file application' }));

            await waitFor(() => expect(submitIecFilingApi).toHaveBeenCalled());
            expect(submitIecFilingApi).toHaveBeenCalledWith(42, 'corporate', 7, {
                businessApplicationId: '556',
                entityType: 'Trust',
                salutation: 'Mr.',
                authorizedPersonId: 'P-1',
                authorizedPerson: 'John Doe',
                preferredSectors: ['Import', 'Export'],
                importDetails: ['Rice', 'Consulting'],
                exportDetails: ['Tea'],
                importGoods: ['Rice'],
                importServices: ['Consulting'],
                exportGoods: ['Tea'],
                exportServices: [],
            });
        });

        it('shows the server message and navigates to tracking on success', async () => {
            useData(reviewData);
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'file application' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(mockDispatch).toHaveBeenCalledWith(toast('Filed!', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(
                `${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`,
                {
                    state: {
                        application: expect.objectContaining({
                            id: 99,
                            applicationId: null,
                            engagementId: 'ENG-1',
                            status: 'COMPLETED',
                            paymentStatus: 'COMPLETED',
                            serviceName: 'Import Export Code',
                            legalBusinessName: 'Other Co',
                        }),
                    },
                }
            );
        });

        it('falls back to the default message and row id when the result has neither', async () => {
            (submitIecFilingApi as Mock).mockResolvedValue({ message: '' });
            useData(reviewData);
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'file application' }));

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(mockDispatch).toHaveBeenCalledWith(toast('Your Application has been filed successfully.', 'success'));
            expect(mockNavigate.mock.calls[0][1].state.application.id).toBe(7);
        });

        it('shows an error toast and stays when filing fails', async () => {
            (submitIecFilingApi as Mock).mockResolvedValue(null);
            useData(reviewData);
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'file application' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to file the application. Please try again.', 'error'))
            );
            expect(mockNavigate).not.toHaveBeenCalled();
        });

        it('does not file without an application row', async () => {
            useData({ ...reviewData, applicationRowId: null });
            render(<IecRegistrationForm />);

            fireEvent.click(screen.getByRole('button', { name: 'file application' }));

            await new Promise((r) => {
                setTimeout(r, 50);
            });
            expect(submitIecFilingApi).not.toHaveBeenCalled();
        });
    });
});
