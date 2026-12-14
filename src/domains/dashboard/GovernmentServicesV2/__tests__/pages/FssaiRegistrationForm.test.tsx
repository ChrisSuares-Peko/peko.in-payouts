import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { parsePanHolder } from '@domains/dashboard/BusinessRegistration/utils/pan';
import { paths } from '@src/routes/paths';

import {
    VendorBusiness,
    VendorDirector,
    VendorServiceDocument,
    submitGovernmentServiceApplicationApi,
    verifyVendorPanApi,
} from '../../apis';
import { FssaiFoodProduct, submitFssaiFilingApi, uploadFssaiDocumentApi } from '../../apis/fssai';
import useFssaiApplicationData from '../../hooks/useFssaiApplicationData';
import FssaiRegistrationForm from '../../pages/FssaiRegistrationForm';
import { FssaiApplicantDetailsValues, Service } from '../../types';
import { EMPTY_FSSAI_VALUES } from '../../utils/fssaiForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('@domains/dashboard/BusinessRegistration/utils/pan', () => ({ parsePanHolder: vi.fn() }));

vi.mock('../../hooks/useFssaiApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    verifyVendorPanApi: vi.fn(),
}));

vi.mock('../../apis/fssai', () => ({
    submitFssaiFilingApi: vi.fn(),
    uploadFssaiDocumentApi: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({ default: () => <div data-testid="rm-card" /> }));
vi.mock('../../components/StepProgress', () => ({ default: () => <div data-testid="step-progress" /> }));

// Step components are presentational — stubbed so the test drives the page's own handlers and
// reads Formik's values back out.
const ValuesProbe = () => {
    const { values } = useFormikContext<FssaiApplicantDetailsValues>();
    return <output data-testid="values">{JSON.stringify(values)}</output>;
};

vi.mock('../../components/fssai/FssaiBusinessInfoStep', () => ({
    default: (props: {
        businesses: VendorBusiness[];
        businessOptions: { label: string; value: string }[];
        onSelectBusiness: (b: VendorBusiness | undefined) => void;
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
        onOpenKindOfBusiness: () => void;
        onOpenFoodProducts: () => void;
        onRemoveFoodProduct: (id: string) => void;
        isPanVerified: boolean;
        onPanChange: (pan: string) => void;
    }) => (
        <div data-testid="business-step">
            <ValuesProbe />
            <span>businessOptions:{JSON.stringify(props.businessOptions)}</span>
            <span>panVerified:{String(props.isPanVerified)}</span>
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
            <button type="button" onClick={props.onOpenKindOfBusiness}>
                open kind of business
            </button>
            <button type="button" onClick={props.onOpenFoodProducts}>
                open food products
            </button>
            <button type="button" onClick={() => props.onRemoveFoodProduct('F-1')}>
                remove milk
            </button>
            <button type="button" onClick={() => props.onPanChange('ABCDE1234F')}>
                enter pan
            </button>
            <button type="button" onClick={() => props.onPanChange('ABC')}>
                enter short pan
            </button>
        </div>
    ),
}));

vi.mock('../../components/fssai/FssaiAddressInfoStep', () => ({
    default: (props: {
        onSelectState: (id: string) => void;
        onSelectDistrict: (id: string) => void;
        onSelectSubDivision: (id: string) => void;
        onSelectVillage: (id: string) => void;
    }) => (
        <div data-testid="address-step">
            <ValuesProbe />
            <button type="button" onClick={() => props.onSelectState('S1')}>
                select state
            </button>
            <button type="button" onClick={() => props.onSelectDistrict('D1')}>
                select district
            </button>
            <button type="button" onClick={() => props.onSelectSubDivision('SD1')}>
                select sub division
            </button>
            <button type="button" onClick={() => props.onSelectVillage('V1')}>
                select village
            </button>
            <button type="button" onClick={() => props.onSelectVillage('missing')}>
                select missing village
            </button>
        </div>
    ),
}));

vi.mock('../../components/fssai/FssaiDocumentsStep', () => ({
    default: (props: {
        documents: Record<string, unknown>;
        requiredDocuments: VendorServiceDocument[];
        showErrors: boolean;
        onFileSelect: (doc: VendorServiceDocument) => (file: File) => boolean;
        onRemove: (key: string) => void;
    }) => {
        const bill = props.requiredDocuments.find((doc) => doc.doc_name === 'Utility Bill')!;
        return (
            <div data-testid="documents-step">
                <span>required:{props.requiredDocuments.map((doc) => doc.doc_name).join('|')}</span>
                <span>showErrors:{String(props.showErrors)}</span>
                <output data-testid="documents">{JSON.stringify(props.documents)}</output>
                <button type="button" onClick={() => props.onFileSelect(bill)(new File(['%PDF'], 'bill.pdf', { type: 'application/pdf' }))}>
                    upload bill
                </button>
                <button type="button" onClick={() => props.onFileSelect(bill)(new File(['x'], 'bill.txt', { type: 'text/plain' }))}>
                    upload text
                </button>
                <button type="button" onClick={() => props.onRemove('1')}>
                    remove bill
                </button>
            </div>
        );
    },
}));

vi.mock('../../components/fssai/FssaiReviewStep', () => ({
    default: (props: {
        isPreviewConfirmed: boolean;
        onConfirmChange: (c: boolean) => void;
        onEdit: (step: number) => void;
        onBack: () => void;
        onSubmit: () => void;
    }) => (
        <div data-testid="review-step">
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
            <button type="button" onClick={props.onSubmit}>
                submit
            </button>
        </div>
    ),
}));

vi.mock('../../components/fssai/FssaiKindOfBusinessModal', () => ({
    default: (props: { open: boolean; onConfirm: (ids: string[]) => void }) => (
        <div data-testid="kob-modal">
            <span>kobOpen:{String(props.open)}</span>
            <button type="button" onClick={() => props.onConfirm(['retailer', 'hotel'])}>
                confirm kind of business
            </button>
        </div>
    ),
}));

vi.mock('../../components/fssai/FssaiFoodProductModal', () => ({
    default: (props: { open: boolean; onConfirm: (products: FssaiFoodProduct[]) => void }) => (
        <div data-testid="food-modal">
            <span>foodOpen:{String(props.open)}</span>
            <button type="button" onClick={() => props.onConfirm([{ id: 'F-2', name: 'Bread' } as FssaiFoodProduct])}>
                confirm food products
            </button>
        </div>
    ),
}));

vi.mock('../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: (props: { isOpen: boolean; relationshipOptions: { value: string }[]; onSave: (d: VendorDirector) => void }) => (
        <div data-testid="director-modal">
            <span>directorOpen:{String(props.isOpen)}</span>
            <span>relationships:{props.relationshipOptions.map((o) => o.value).join('|')}</span>
            <button type="button" onClick={() => props.onSave({ first_name: 'Asha', last_name: 'Rao' })}>
                save director
            </button>
        </div>
    ),
}));

const mockService: Service = {
    id: 12,
    serviceId: 152,
    name: 'FSSAI Registration',
    slug: 'fssai-registration',
    accessKey: 'govt_fssai',
    description: 'Register for FSSAI',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const validValues: FssaiApplicantDetailsValues = {
    ...EMPTY_FSSAI_VALUES,
    businessApplicationId: '500',
    salutation: 'Mr.',
    entityType: 'Partnership',
    authorizedPersonId: 'P-1',
    authorizedPerson: 'John Doe',
    kindOfBusinessIds: ['retailer'],
    foodProductIds: ['F-1'],
    address: '12 MG Road',
    stateId: 'S1',
    state: 'Kerala',
    pincode: '682001',
    districtId: 'D1',
    subDivisionId: 'SD1',
    villageId: 'V1',
};

const businesses = [
    { application_id: 500, business_name: 'Acme Foods', constitution: 'Partnership' },
    { application_id: 501, business_name: 'Beta Bakes', constitution: 'Private Limited Company' },
] as VendorBusiness[];

const vendorDocuments = [
    { doc_name: 'Utility Bill', document_Nid: 1 },
    { doc_name: 'Rental Agreement', document_Nid: 2 },
    { doc_name: 'Legal Ownership Document', document_Nid: 3 },
    { doc_name: 'Partnership Deed', document_Nid: 4 },
    { doc_name: 'Trust Deed', document_Nid: 5 },
] as VendorServiceDocument[];

const milk = { id: 'F-1', name: 'Milk' } as FssaiFoodProduct;
const cheese = { id: 'F-3', name: 'Cheese' } as FssaiFoodProduct;

const mockNavigate = vi.fn();
const setCurrentStep = vi.fn();
const setBusinessName = vi.fn();
const loadDirectors = vi.fn();
const addDirector = vi.fn();
const setSelectedFoodProducts = vi.fn();
const loadDistricts = vi.fn();
const loadSubDivisions = vi.fn();
const loadVillages = vi.fn();

const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

const mockHook = (overrides: Record<string, unknown> = {}) => {
    (useFssaiApplicationData as Mock).mockReturnValue({
        userId: 1,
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
        initialValues: validValues,
        businessName: 'Acme Foods',
        setBusinessName,
        businesses,
        isLoadingBusinesses: false,
        kindOfBusinessRows: [],
        directors: [{ people_id: 'P-1', first_name: 'John', last_name: 'Doe' }],
        isLoadingDirectors: false,
        isSavingDirector: false,
        loadDirectors,
        addDirector,
        selectedFoodProducts: [milk, cheese],
        setSelectedFoodProducts,
        foodProductSearchResults: [],
        isFoodSearching: false,
        searchFoodProducts: vi.fn(),
        vendorDocuments,
        isLoadingVendorDocuments: false,
        stateOptions: [{ id: 'S1', name: 'Kerala' }],
        isLoadingStates: false,
        districtOptions: [{ id: 'D1', name: 'Ernakulam' }],
        isLoadingDistricts: false,
        loadDistricts,
        subDivisionOptions: [{ id: 'SD1', name: 'Kochi' }],
        isLoadingSubDivisions: false,
        loadSubDivisions,
        villageOptions: [{ id: 'V1', name: 'Edappally' }],
        isLoadingVillages: false,
        loadVillages,
        ...overrides,
    });
};

const readValues = (): FssaiApplicantDetailsValues => JSON.parse(screen.getByTestId('values').textContent ?? '{}');
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

vi.setConfig({ testTimeout: 30000 });

describe('FssaiRegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (uploadFssaiDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/bill.pdf' });
        (submitFssaiFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        (verifyVendorPanApi as Mock).mockResolvedValue({ raw: true });
        (parsePanHolder as Mock).mockReturnValue({ fullName: 'John Doe' });
        addDirector.mockResolvedValue({ peopleId: 'P-9' });
        mockHook();
    });

    describe('guards', () => {
        it('redirects to explore when there is no service', () => {
            mockHook({ selectedService: null });
            render(<FssaiRegistrationForm />);
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
        });

        it.each([{ isFetchingService: true }, { hasCheckedDraft: false }])('shows a loader while %o', (state) => {
            mockHook(state);
            render(<FssaiRegistrationForm />);
            expect(screen.queryByTestId('business-step')).not.toBeInTheDocument();
            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });

    describe('business info step', () => {
        it('builds business options from the vendor businesses', () => {
            render(<FssaiRegistrationForm />);
            const options = [
                { label: 'Acme Foods', value: '500' },
                { label: 'Beta Bakes', value: '501' },
            ];
            expect(screen.getByText(`businessOptions:${JSON.stringify(options)}`)).toBeInTheDocument();
        });

        it('does not save or advance when the form is invalid', async () => {
            mockHook({ initialValues: { ...validValues, kindOfBusinessIds: [] } });
            render(<FssaiRegistrationForm />);

            click('Continue');
            await settle();

            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft under fssaiForm and advances an Online application', async () => {
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_fssai',
                applicationId: 7,
                formData: { fssaiForm: validValues, currentStep: 1 },
            });
        });

        it('advances without saving when there is no application row', async () => {
            mockHook({ applicationRowId: null });
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
        });

        it('blocks a Tatkal application until the PAN is verified', async () => {
            mockHook({ initialValues: { ...validValues, filingMethod: 'Tatkal', numberOfYears: '1', pan: 'ABCDE1234F' } });
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('PAN could not be verified. Please enter a valid PAN.', 'error'))
            );
            expect(setCurrentStep).not.toHaveBeenCalled();

            click('enter pan');
            await waitFor(() => expect(screen.getByText('panVerified:true')).toBeInTheDocument());
            expect(verifyVendorPanApi).toHaveBeenCalledWith(1, 'corporate', 'ABCDE1234F');
            expect(mockDispatch).toHaveBeenCalledWith(toast('PAN verified — John Doe', 'success'));

            click('Continue');
            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(1));
        });

        it('uses a generic success message when the PAN holder has no name', async () => {
            (parsePanHolder as Mock).mockReturnValue({ fullName: '' });
            render(<FssaiRegistrationForm />);

            click('enter pan');

            await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith(toast('PAN verified successfully', 'success')));
        });

        it('reports a PAN that cannot be verified', async () => {
            (verifyVendorPanApi as Mock).mockResolvedValue(null);
            render(<FssaiRegistrationForm />);

            click('enter pan');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('PAN could not be verified. Please enter a valid PAN.', 'error'))
            );
            expect(screen.getByText('panVerified:false')).toBeInTheDocument();
        });

        it('skips verification for an incomplete PAN', () => {
            render(<FssaiRegistrationForm />);
            click('enter short pan');
            expect(verifyVendorPanApi).not.toHaveBeenCalled();
        });

        it('prefills entity type, clears the person and loads directors for a picked business', async () => {
            render(<FssaiRegistrationForm />);

            click('select business');

            await waitFor(() => expect(readValues().entityType).toBe('Private Limited Company'));
            expect(readValues().authorizedPersonId).toBe('');
            expect(readValues().authorizedPerson).toBe('');
            expect(setBusinessName).toHaveBeenCalledWith('Beta Bakes');
            expect(loadDirectors).toHaveBeenCalledWith(501);
        });

        it('ignores an unknown business', () => {
            render(<FssaiRegistrationForm />);
            click('select no business');
            expect(setBusinessName).not.toHaveBeenCalled();
            expect(loadDirectors).not.toHaveBeenCalled();
        });

        it('sets the authorized person from the picked director or blanks an unknown one', async () => {
            mockHook({ initialValues: { ...validValues, authorizedPersonId: '', authorizedPerson: '' } });
            render(<FssaiRegistrationForm />);

            click('select director');
            await waitFor(() => expect(readValues().authorizedPerson).toBe('John Doe'));
            expect(readValues().authorizedPersonId).toBe('P-1');

            click('select missing director');
            await waitFor(() => expect(readValues().authorizedPersonId).toBe('missing'));
            expect(readValues().authorizedPerson).toBe('');
        });

        it('removes a food product from both the list and the form', async () => {
            render(<FssaiRegistrationForm />);

            click('remove milk');

            expect(setSelectedFoodProducts).toHaveBeenCalledWith([cheese]);
            await waitFor(() => expect(readValues().foodProductIds).toEqual(['F-3']));
        });

        it('stores confirmed kind-of-business and food product selections', async () => {
            render(<FssaiRegistrationForm />);

            click('open kind of business');
            expect(screen.getByText('kobOpen:true')).toBeInTheDocument();
            click('confirm kind of business');
            click('open food products');
            expect(screen.getByText('foodOpen:true')).toBeInTheDocument();
            click('confirm food products');

            await waitFor(() => expect(readValues().kindOfBusinessIds).toEqual(['retailer', 'hotel']));
            expect(readValues().foodProductIds).toEqual(['F-2']);
            expect(setSelectedFoodProducts).toHaveBeenCalledWith([{ id: 'F-2', name: 'Bread' }]);
        });
    });

    describe('adding a director', () => {
        it('offers the relationships allowed for the entity type', () => {
            render(<FssaiRegistrationForm />);
            expect(screen.getByText('relationships:Partner|Witness')).toBeInTheDocument();
        });

        it('warns when no business is selected yet', async () => {
            mockHook({ gid: null });
            render(<FssaiRegistrationForm />);

            click('save director');

            await waitFor(() => expect(mockDispatch).toHaveBeenCalledWith(toast('Please select a business first.', 'warning')));
            expect(addDirector).not.toHaveBeenCalled();
        });

        it('saves the director against the business and selects them', async () => {
            render(<FssaiRegistrationForm />);
            click('add director');
            expect(screen.getByText('directorOpen:true')).toBeInTheDocument();

            click('save director');

            await waitFor(() => expect(screen.getByText('directorOpen:false')).toBeInTheDocument());
            expect(addDirector).toHaveBeenCalledWith({ first_name: 'Asha', last_name: 'Rao' }, 'GID-1', '500');
            expect(mockDispatch).toHaveBeenCalledWith(toast('Director added successfully.', 'success'));
            expect(readValues().authorizedPersonId).toBe('P-9');
            expect(readValues().authorizedPerson).toBe('Asha Rao');
        });

        it('closes without selecting when the saved director has no people id', async () => {
            addDirector.mockResolvedValue({ peopleId: null });
            render(<FssaiRegistrationForm />);
            click('add director');

            click('save director');

            await waitFor(() => expect(screen.getByText('directorOpen:false')).toBeInTheDocument());
            expect(readValues().authorizedPersonId).toBe('P-1');
        });

        it('shows an error when saving fails', async () => {
            addDirector.mockResolvedValue(null);
            render(<FssaiRegistrationForm />);
            click('add director');

            click('save director');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to add the director. Please try again.', 'error'))
            );
            expect(screen.getByText('directorOpen:true')).toBeInTheDocument();
        });
    });

    describe('address info step', () => {
        beforeEach(() =>
            mockHook({
                currentStep: 1,
                initialValues: { ...validValues, district: 'Old', subDivision: 'Old', village: 'Old' },
            })
        );

        it('picking a state names it, clears every lower level and loads districts', async () => {
            render(<FssaiRegistrationForm />);

            click('select state');

            await waitFor(() => expect(readValues().districtId).toBe(''));
            expect(readValues()).toMatchObject({
                stateId: 'S1',
                state: 'Kerala',
                district: '',
                subDivisionId: '',
                subDivision: '',
                villageId: '',
                village: '',
            });
            expect(loadDistricts).toHaveBeenCalledWith('S1');
        });

        it('picking a district clears sub division and village and loads sub divisions', async () => {
            render(<FssaiRegistrationForm />);

            click('select district');

            await waitFor(() => expect(readValues().subDivisionId).toBe(''));
            expect(readValues()).toMatchObject({ stateId: 'S1', districtId: 'D1', district: 'Ernakulam', villageId: '', village: '' });
            expect(loadSubDivisions).toHaveBeenCalledWith('D1');
        });

        it('picking a sub division clears the village and loads villages', async () => {
            render(<FssaiRegistrationForm />);

            click('select sub division');

            await waitFor(() => expect(readValues().villageId).toBe(''));
            expect(readValues()).toMatchObject({ districtId: 'D1', subDivisionId: 'SD1', subDivision: 'Kochi' });
            expect(loadVillages).toHaveBeenCalledWith('SD1');
        });

        it('names the picked village, or blanks an unknown one', async () => {
            render(<FssaiRegistrationForm />);

            click('select village');
            await waitFor(() => expect(readValues().village).toBe('Edappally'));

            click('select missing village');
            await waitFor(() => expect(readValues().villageId).toBe('missing'));
            expect(readValues().village).toBe('');
        });

        it('saves and advances when the address is valid', async () => {
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(2));
        });

        it('does not advance with an invalid address', async () => {
            mockHook({ currentStep: 1, initialValues: { ...validValues, pincode: '123' } });
            render(<FssaiRegistrationForm />);

            click('Continue');
            await settle();

            expect(setCurrentStep).not.toHaveBeenCalled();
        });
    });

    describe('documents step', () => {
        beforeEach(() => mockHook({ currentStep: 2 }));

        it('shows the address-proof options and constitution doc for the entity type', () => {
            render(<FssaiRegistrationForm />);
            expect(screen.getByText('required:Utility Bill|Rental Agreement|Legal Ownership Document|Partnership Deed')).toBeInTheDocument();
        });

        it('shows errors and stays put while required documents are missing', async () => {
            render(<FssaiRegistrationForm />);
            expect(screen.getByText('showErrors:false')).toBeInTheDocument();

            click('Continue');

            await waitFor(() => expect(screen.getByText('showErrors:true')).toBeInTheDocument());
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('still blocks when only the address proof is uploaded', async () => {
            mockHook({ currentStep: 2, initialValues: { ...validValues, documents: { '2': { docUrl: 'u', fileName: 'r.pdf' } } } });
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() => expect(screen.getByText('showErrors:true')).toBeInTheDocument());
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('still blocks when only the constitution doc is uploaded', async () => {
            mockHook({ currentStep: 2, initialValues: { ...validValues, documents: { '4': { docUrl: 'u', fileName: 'deed.pdf' } } } });
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() => expect(screen.getByText('showErrors:true')).toBeInTheDocument());
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('advances once the constitution doc and any one address proof are uploaded', async () => {
            const documents = { '3': { docUrl: 'u', fileName: 'own.pdf' }, '4': { docUrl: 'u', fileName: 'deed.pdf' } };
            mockHook({ currentStep: 2, initialValues: { ...validValues, documents } });
            render(<FssaiRegistrationForm />);

            click('Continue');

            await waitFor(() => expect(setCurrentStep).toHaveBeenCalledWith(3));
            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.currentStep).toBe(3);
        });

        it('uploads a document and stores its URL', async () => {
            render(<FssaiRegistrationForm />);

            click('upload bill');

            await waitFor(() =>
                expect(screen.getByTestId('documents')).toHaveTextContent(
                    JSON.stringify({ '1': { docUrl: 'https://cdn/bill.pdf', fileName: 'bill.pdf' } })
                )
            );
            expect(uploadFssaiDocumentApi).toHaveBeenCalledWith(1, 'corporate', 'govt_fssai', expect.any(String), 'bill.pdf', 1, 'Utility Bill', 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Document uploaded successfully.', 'success'));
        });

        it('clears the slot and shows an error when the upload fails', async () => {
            (uploadFssaiDocumentApi as Mock).mockResolvedValue(null);
            render(<FssaiRegistrationForm />);

            click('upload bill');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload the document. Please try again.', 'error'))
            );
            expect(screen.getByTestId('documents')).toHaveTextContent(JSON.stringify({ '1': null }));
        });

        it('ignores files that are not images or PDFs', () => {
            render(<FssaiRegistrationForm />);
            click('upload text');
            expect(uploadFssaiDocumentApi).not.toHaveBeenCalled();
        });

        it('removes a document', async () => {
            mockHook({ currentStep: 2, initialValues: { ...validValues, documents: { '1': { docUrl: 'u', fileName: 'f' } } } });
            render(<FssaiRegistrationForm />);

            click('remove bill');

            await waitFor(() => expect(screen.getByTestId('documents')).toHaveTextContent(JSON.stringify({ '1': null })));
        });
    });

    describe('review step', () => {
        beforeEach(() => mockHook({ currentStep: 3 }));

        it('files the application and opens tracking', async () => {
            render(<FssaiRegistrationForm />);

            click('submit');

            await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
            expect(submitFssaiFilingApi).toHaveBeenCalledWith(1, 'corporate', 'govt_fssai', validValues, 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('FSSAI application submitted successfully.', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                state: {
                    application: expect.objectContaining({
                        id: 99,
                        applicationId: null,
                        engagementId: 'ENG-1',
                        status: 'COMPLETED',
                        serviceName: 'FSSAI Registration',
                        legalBusinessName: 'Acme Foods',
                    }),
                },
            });
        });

        it('shows an error and stays on review when filing fails', async () => {
            (submitFssaiFilingApi as Mock).mockResolvedValue(null);
            render(<FssaiRegistrationForm />);

            click('submit');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to submit the FSSAI application. Please try again.', 'error'))
            );
            expect(mockNavigate).not.toHaveBeenCalled();
        });

        it('resets the confirmation when jumping back to edit', () => {
            render(<FssaiRegistrationForm />);

            click('confirm');
            expect(screen.getByText('confirmed:true')).toBeInTheDocument();
            click('edit');

            expect(setCurrentStep).toHaveBeenCalledWith(0);
            expect(screen.getByText('confirmed:false')).toBeInTheDocument();
        });

        it('goes back to the documents step', () => {
            render(<FssaiRegistrationForm />);
            click('review back');
            expect(setCurrentStep).toHaveBeenCalledWith(2);
        });
    });
});
