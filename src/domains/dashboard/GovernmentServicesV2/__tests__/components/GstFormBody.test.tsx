import { fireEvent, render, screen } from '@testing-library/react';
import { RcFile } from 'antd/es/upload';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import GstFormBody from '../../components/GstFormBody';
import useGstFormActions from '../../hooks/useGstFormActions';
import { GstApplicationValues, Service } from '../../types';
import { EMPTY_GST_VALUES, GstDocumentKey } from '../../utils/gstForm';

// First renders are slow when the suite runs under parallel load.
vi.setConfig({ testTimeout: 30000 });

const USER_ROLE = 'corporate';

vi.mock('../../hooks/useGstFormActions', () => ({
    default: vi.fn(),
}));

vi.mock('../../components/RelationshipManagerCard', () => ({
    default: ({ engagementId }: { engagementId: string | null }) => <div data-testid="rm-card">{engagementId}</div>,
}));

vi.mock('../../components/steps/GstApplicantDetailsStep', () => ({
    default: ({ userId, role }: { userId: number; role: string }) => (
        <div data-testid="applicant-step">{`user:${userId}:${role}`}</div>
    ),
}));

vi.mock('../../components/steps/GstAddressDetailsStep', () => ({
    default: ({
        statesOptions,
        isLookingUpJurisdiction,
        onPincodeChange,
    }: {
        statesOptions: unknown[];
        isLookingUpJurisdiction: boolean;
        onPincodeChange: (value: string) => void;
    }) => (
        <div data-testid="address-step">
            <span>{`states:${statesOptions.length}`}</span>
            <span>{`looking-up:${String(isLookingUpJurisdiction)}`}</span>
            <button type="button" onClick={() => onPincodeChange('560001')}>
                Change pincode
            </button>
        </div>
    ),
}));

vi.mock('../../components/steps/GstInformationStep', () => ({
    default: ({
        hsnSelectedCodes,
        onHsnSearch,
        onHsnSelectionChange,
    }: {
        hsnSelectedCodes: string[];
        onHsnSearch: (value: string) => void;
        onHsnSelectionChange: (codes: string[]) => void;
    }) => (
        <div data-testid="information-step">
            <span>{`codes:${hsnSelectedCodes.join(',')}`}</span>
            <button type="button" onClick={() => onHsnSearch('wheat')}>
                Search HSN
            </button>
            <button type="button" onClick={() => onHsnSelectionChange(['1001'])}>
                Select HSN
            </button>
        </div>
    ),
}));

vi.mock('../../components/steps/GstDocumentsStep', () => ({
    default: ({
        onFileSelect,
        onRemove,
    }: {
        onFileSelect: (key: GstDocumentKey, vendorDocType: string) => (file: RcFile) => boolean;
        onRemove: (key: GstDocumentKey) => void;
    }) => (
        <div data-testid="documents-step">
            <button
                type="button"
                onClick={() => onFileSelect('electricityBill', 'Electricity Bill')({ name: 'bill.pdf' } as RcFile)}
            >
                Pick document
            </button>
            <button type="button" onClick={() => onRemove('electricityBill')}>
                Remove document
            </button>
        </div>
    ),
}));

vi.mock('../../components/steps/GstReviewStep', () => ({
    default: ({ onEdit }: { onEdit: (step: number) => void }) => (
        <div data-testid="review-step">
            <button type="button" onClick={() => onEdit(1)}>
                Edit address
            </button>
        </div>
    ),
}));

const service: Service = {
    id: 10,
    serviceId: 79,
    name: 'GST Registration',
    slug: 'gst-registration',
    accessKey: 'govt_gst_registration',
    description: 'Register for GST',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 'Free',
};

const documentSelectHandler = vi.fn(() => false);

const actions = {
    handleNext: vi.fn(),
    isSubmittingFiling: false,
    handleSubmitFiling: vi.fn(),
    statesOptions: [{ label: 'Karnataka', value: 'Karnataka' }],
    circleOptions: [],
    commissionerateOptions: [],
    divisionOptions: [],
    rangeOptions: [],
    isLookingUpJurisdiction: true,
    handlePincodeChange: vi.fn(),
    hsnSearchResults: [],
    isSearchingHsn: false,
    handleHsnSearch: vi.fn(),
    hsnSelectedCodes: ['1001', '1002'],
    handleHsnSelectionChange: vi.fn(),
    isUploadingDocument: {},
    handleDocumentFileSelect: vi.fn(() => documentSelectHandler),
    handleDocumentRemove: vi.fn(),
};

const setCurrentStep = vi.fn();
const goBack = vi.fn();
const navigate = vi.fn();

const renderBody = (currentStep: number, values: Partial<GstApplicationValues> = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_GST_VALUES, ...values }} onSubmit={vi.fn()}>
            {(formik) => (
                <GstFormBody
                    values={formik.values}
                    setFieldValue={formik.setFieldValue}
                    validateForm={formik.validateForm}
                    setTouched={formik.setTouched}
                    setErrors={formik.setErrors}
                    userId={1}
                    role={USER_ROLE}
                    selectedService={service}
                    applicationRowId={7}
                    applicationNumber="APP-555"
                    engagementId="ENG-1"
                    currentStep={currentStep}
                    setCurrentStep={setCurrentStep}
                    navigate={navigate}
                    goBack={goBack}
                />
            )}
        </Formik>
    );

describe('GstFormBody', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useGstFormActions as Mock).mockReturnValue(actions);
    });

    it('passes the form bag and page data to useGstFormActions', () => {
        renderBody(0, { businessName: 'Peko' });

        expect(useGstFormActions).toHaveBeenCalledWith(
            expect.objectContaining({
                values: expect.objectContaining({ businessName: 'Peko' }),
                userId: 1,
                role: 'corporate',
                selectedService: service,
                applicationRowId: 7,
                applicationNumber: 'APP-555',
                engagementId: 'ENG-1',
                currentStep: 0,
                setCurrentStep,
                navigate,
            })
        );
    });

    it('renders the applicant step with the RM card on step 0, and Back calls goBack', () => {
        renderBody(0);

        expect(screen.getByTestId('applicant-step')).toHaveTextContent('user:1:corporate');
        expect(screen.getByTestId('rm-card')).toHaveTextContent('ENG-1');
        expect(screen.queryByText(/I have reviewed and confirm/)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(goBack).toHaveBeenCalled();
        expect(setCurrentStep).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        expect(actions.handleNext).toHaveBeenCalled();
    });

    it('renders the address step and wires its handlers', () => {
        renderBody(1);

        expect(screen.getByText('states:1')).toBeInTheDocument();
        expect(screen.getByText('looking-up:true')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Change pincode' }));
        expect(actions.handlePincodeChange).toHaveBeenCalledWith('560001');

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(setCurrentStep).toHaveBeenCalledWith(0);
        expect(goBack).not.toHaveBeenCalled();
    });

    it('renders the GST information step and wires its handlers', () => {
        renderBody(2);

        expect(screen.getByText('codes:1001,1002')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Search HSN' }));
        fireEvent.click(screen.getByRole('button', { name: 'Select HSN' }));
        expect(actions.handleHsnSearch).toHaveBeenCalledWith('wheat');
        expect(actions.handleHsnSelectionChange).toHaveBeenCalledWith(['1001']);
    });

    it('renders the documents step and wires its handlers', () => {
        renderBody(3);

        fireEvent.click(screen.getByRole('button', { name: 'Pick document' }));
        expect(actions.handleDocumentFileSelect).toHaveBeenCalledWith('electricityBill', 'Electricity Bill');
        expect(documentSelectHandler).toHaveBeenCalledWith({ name: 'bill.pdf' });

        fireEvent.click(screen.getByRole('button', { name: 'Remove document' }));
        expect(actions.handleDocumentRemove).toHaveBeenCalledWith('electricityBill');
        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    });

    it('renders the review step with the confirmation checkbox and Submit on the last step', () => {
        renderBody(4);

        expect(screen.getByTestId('review-step')).toBeInTheDocument();
        expect(screen.queryByTestId('rm-card')).not.toBeInTheDocument();
        expect(
            screen.getByText('I have reviewed and confirm that all the above details are accurate.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Edit address' }));
        expect(setCurrentStep).toHaveBeenCalledWith(1);

        fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
        expect(actions.handleSubmitFiling).toHaveBeenCalled();
        expect(actions.handleNext).not.toHaveBeenCalled();
    });

    it('toggles filingConfirmed through the checkbox', () => {
        renderBody(4);

        const checkbox = document.getElementById('filingConfirmed-checkbox') as HTMLInputElement;
        expect(checkbox.checked).toBe(false);
        fireEvent.click(checkbox);
        expect(checkbox.checked).toBe(true);
    });

    it('shows a loading Submit button while filing', () => {
        (useGstFormActions as Mock).mockReturnValue({ ...actions, isSubmittingFiling: true });

        renderBody(4);

        expect(screen.getByRole('button', { name: /Submit/ })).toHaveClass('ant-btn-loading');
    });

    it('does not show Next as loading on earlier steps even while filing', () => {
        (useGstFormActions as Mock).mockReturnValue({ ...actions, isSubmittingFiling: true });

        renderBody(1);

        expect(screen.getByRole('button', { name: 'Next' })).not.toHaveClass('ant-btn-loading');
    });
});
