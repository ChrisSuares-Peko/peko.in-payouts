import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { VendorBusinessDetail, VendorDirector } from '../../apis';
import PtFormBody from '../../components/PtFormBody';
import usePtFormActions from '../../hooks/usePtFormActions';
import { Service } from '../../types';
import { EMPTY_PT_VALUES } from '../../utils/ptForm';

const mockDispatch = vi.fn();
const mockHandleNext = vi.fn();
const mockHandleDocumentsNext = vi.fn();
const mockHandleSubmitFiling = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('@components/atomic/inputs/CheckboxInput', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div data-testid="confirm-checkbox">{children}</div>,
}));

vi.mock('../../hooks/usePtFormActions', () => ({ default: vi.fn() }));

vi.mock('../../components/RelationshipManagerCard', () => ({ default: () => <div data-testid="rm-card" /> }));

vi.mock('../../components/pt/PtMainStep', () => ({
    default: (props: {
        directorOptions: { label: string; value: string }[];
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
    }) => (
        <div data-testid="main-step">
            <span>directors:{props.directorOptions.map((o) => `${o.label}=${o.value}`).join('|')}</span>
            <button type="button" onClick={() => props.onSelectDirector('P-1')}>
                select john
            </button>
            <button type="button" onClick={() => props.onSelectDirector('P-3')}>
                select asha
            </button>
            <button type="button" onClick={() => props.onSelectDirector('P-2')}>
                select witness
            </button>
            <button type="button" onClick={props.onAddDirector}>
                add director
            </button>
        </div>
    ),
}));

vi.mock('../../components/pt/PtDocumentsStep', () => ({
    default: ({ requiredDocNames }: { requiredDocNames: string[] }) => (
        <div data-testid="documents-step">required:{requiredDocNames.join('|')}</div>
    ),
}));

vi.mock('../../components/pt/PtReviewStep', () => ({
    default: () => <div data-testid="review-step" />,
}));

vi.mock('../../components/vendorDirector/AddVendorDirectorModal', () => ({
    default: (props: { isOpen: boolean; onSave: (d: VendorDirector) => void }) => (
        <div data-testid="add-modal">
            <span>open:{String(props.isOpen)}</span>
            <button
                type="button"
                onClick={() => props.onSave({ salutation: 'Ms.', first_name: 'Asha', last_name: 'Rao', mobile: '9876543210' })}
            >
                save director
            </button>
            <button type="button" onClick={() => props.onSave({ first_name: 'Ravi' })}>
                save director without salutation
            </button>
        </div>
    ),
}));

const mockService: Service = {
    id: 2,
    serviceId: 31,
    name: 'Professional Tax Registration',
    slug: 'pt-registration',
    accessKey: 'govt_pt',
    description: 'Register for PT',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const vendorBusiness = {
    application_id: 500,
    gid: 9,
    business_name: '',
    trade_name: 'Acme Traders',
    constitution: 'Private Limited Company',
} as VendorBusinessDetail;

const directors: VendorDirector[] = [
    { people_id: 'P-1', first_name: 'John', last_name: 'Doe', mobile: '9000000001', relationship: 'Director' },
    { people_id: 'P-2', first_name: 'Will', relationship: ' witness ' },
    { people_id: 'P-3', salutation: 'Ms.', first_name: 'Asha', relationship: 'Director and Shareholder' },
    { people_id: 'P-4', first_name: 'Sam', relationship: 'Shareholder' },
];

const USER_ROLE = 'corporate';
const setFieldValue = vi.fn();
const setCurrentStep = vi.fn();
const addDirector = vi.fn();

type Props = Parameters<typeof PtFormBody>[0];

const renderBody = (overrides: Partial<Props> = {}) =>
    render(
        <PtFormBody
            values={EMPTY_PT_VALUES}
            setFieldValue={setFieldValue}
            validateForm={vi.fn()}
            setTouched={vi.fn()}
            setErrors={vi.fn()}
            userId={1}
            role={USER_ROLE}
            selectedService={mockService}
            applicationRowId={7}
            engagementId="ENG-1"
            vendorBusiness={vendorBusiness}
            isFetchingBusiness={false}
            isChennai={false}
            directors={directors}
            isSavingDirector={false}
            addDirector={addDirector}
            vendorDocuments={[]}
            isLoadingVendorDocuments={false}
            currentStep={0}
            setCurrentStep={setCurrentStep}
            navigate={vi.fn()}
            relationshipOptions={[]}
            {...overrides}
        />
    );

describe('PtFormBody', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (usePtFormActions as Mock).mockReturnValue({
            handleNext: mockHandleNext,
            handleDocumentsNext: mockHandleDocumentsNext,
            requiredDocNames: ['Incorporation Certificate'],
            isUploadingDocument: {},
            handleDocumentFileSelect: vi.fn(),
            handleDocumentRemove: vi.fn(),
            isSubmittingFiling: false,
            handleSubmitFiling: mockHandleSubmitFiling,
        });
        addDirector.mockResolvedValue({ peopleId: 'P-9' });
    });

    it('passes the business context to the form actions, falling back to trade name', () => {
        renderBody();

        expect(usePtFormActions).toHaveBeenCalledWith(
            expect.objectContaining({
                vendorApplicationId: 500,
                entityType: 'Private Limited Company',
                businessName: 'Acme Traders',
            })
        );
    });

    it('passes empty business context when the business is not loaded', () => {
        renderBody({ vendorBusiness: null });

        expect(usePtFormActions).toHaveBeenCalledWith(
            expect.objectContaining({ vendorApplicationId: null, entityType: '', businessName: '' })
        );
    });

    describe('authorized person', () => {
        it('never offers standalone refused relationships but keeps compound ones', () => {
            renderBody();
            expect(screen.getByText('directors:John Doe=P-1|Asha=P-3')).toBeInTheDocument();
        });

        it('fills name and mobile from the picked person without forcing a salutation', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'select john' }));

            expect(setFieldValue).toHaveBeenCalledWith('selectedDirectorId', 'P-1');
            expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'John Doe');
            expect(setFieldValue).toHaveBeenCalledWith('mobileNumber', '9000000001');
            expect(setFieldValue).not.toHaveBeenCalledWith('salutation', expect.anything());
        });

        it('fills the salutation when the person record has one and blanks a missing mobile', () => {
            renderBody();

            fireEvent.click(screen.getByRole('button', { name: 'select asha' }));

            expect(setFieldValue).toHaveBeenCalledWith('salutation', 'Ms.');
            expect(setFieldValue).toHaveBeenCalledWith('mobileNumber', '');
        });

        it('ignores a refused person id', () => {
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'select witness' }));
            expect(setFieldValue).not.toHaveBeenCalled();
        });
    });

    describe('adding an authorized person', () => {
        it('saves against the business and selects the new person', async () => {
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));
            expect(screen.getByText('open:true')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() => expect(screen.getByText('open:false')).toBeInTheDocument());
            expect(addDirector).toHaveBeenCalledWith(expect.objectContaining({ first_name: 'Asha' }), '9', 500);
            expect(setFieldValue).toHaveBeenCalledWith('selectedDirectorId', 'P-9');
            expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Asha Rao');
            expect(setFieldValue).toHaveBeenCalledWith('mobileNumber', '9876543210');
            expect(setFieldValue).toHaveBeenCalledWith('salutation', 'Ms.');
        });

        it('does not set a salutation the new person lacks', async () => {
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));

            fireEvent.click(screen.getByRole('button', { name: 'save director without salutation' }));

            await waitFor(() => expect(setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Ravi'));
            expect(setFieldValue).not.toHaveBeenCalledWith('salutation', expect.anything());
        });

        it('keeps the modal open and shows an error when saving fails', async () => {
            addDirector.mockResolvedValue({ peopleId: null });
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Unable to add the authorized person. Please try again.', variant: 'error' },
                })
            );
            expect(setFieldValue).not.toHaveBeenCalled();
            expect(screen.getByText('open:true')).toBeInTheDocument();
        });

        it('does nothing without a loaded business', async () => {
            renderBody({ vendorBusiness: null });

            fireEvent.click(screen.getByRole('button', { name: 'save director' }));

            await Promise.resolve();
            expect(addDirector).not.toHaveBeenCalled();
        });
    });

    describe('primary action', () => {
        it('runs Main-step validation on Continue', () => {
            renderBody();
            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
            expect(mockHandleNext).toHaveBeenCalled();
        });

        it('runs the documents check on the Documents step and passes required doc names', () => {
            renderBody({ currentStep: 1 });

            expect(screen.getByText('required:Incorporation Certificate')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

            expect(mockHandleDocumentsNext).toHaveBeenCalled();
            expect(mockHandleNext).not.toHaveBeenCalled();
        });

        it('files on Submit at Review and steps back with Back', () => {
            renderBody({ currentStep: 2 });

            fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
            fireEvent.click(screen.getByRole('button', { name: 'Back' }));

            expect(mockHandleSubmitFiling).toHaveBeenCalled();
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });
    });
});
