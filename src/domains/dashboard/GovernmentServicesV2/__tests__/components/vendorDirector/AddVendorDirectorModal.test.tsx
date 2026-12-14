import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useField } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { verifyVendorPanApi } from '../../../apis';
import AddVendorDirectorModal from '../../../components/vendorDirector/AddVendorDirectorModal';

vi.setConfig({ testTimeout: 30000 });

const ROLE = 'corporate';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../../apis', () => ({
    verifyVendorPanApi: vi.fn(),
}));

// antd's DatePicker can't be typed into reliably in jsdom — a plain Formik-bound input stands in,
// holding the same DD-MM-YYYY string the real DatePickerInput writes.
vi.mock('@components/atomic/inputs/DatePickerInput', () => ({
    default: function MockDatePickerInput({ name, label, placeholder }: { name: string; label: string; placeholder: string }) {
        const [field, meta] = useField(name);
        return (
            <div>
                <label htmlFor={name}>{label}</label>
                <input id={name} placeholder={placeholder} {...field} />
                {meta.touched && meta.error && <span>{meta.error}</span>}
            </div>
        );
    },
}));

const RELATIONSHIP_OPTIONS = [
    { label: 'Proprietor', value: 'Proprietor' },
    { label: 'Witness', value: 'Witness' },
];

const onCancel = vi.fn();
const onSave = vi.fn();

const renderModal = (props: Partial<Parameters<typeof AddVendorDirectorModal>[0]> = {}) =>
    render(
        <AddVendorDirectorModal
            isOpen
            isSaving={false}
            relationshipOptions={RELATIONSHIP_OPTIONS}
            userId={42}
            role={ROLE}
            onCancel={onCancel}
            onSave={onSave}
            {...props}
        />
    );

const type = (placeholder: string, value: string) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

const pickOption = async (name: string, label: string) => {
    fireEvent.mouseDown(document.getElementById(name)!);
    fireEvent.click(await screen.findByText(label, { selector: '.ant-select-item-option-content' }));
};

const fillValidForm = async (panOrPassport: string) => {
    type('Enter PAN or Passport', panOrPassport);
    await pickOption('relationship', 'Proprietor');
    type('Enter first name', 'John');
    type('Enter last name', 'Doe');
    await pickOption('salutation', 'Mr.');
    type('Select date of birth', '15-08-1990');
    await pickOption('qualification', 'Diploma');
    await pickOption('occupation', 'Professional');
    type('Enter email address', 'john@peko.in');
    type('Enter 10-digit mobile number', '9876543210');
};

const clickAdd = () => fireEvent.click(screen.getByRole('button', { name: 'Add' }));

describe('AddVendorDirectorModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (verifyVendorPanApi as Mock).mockResolvedValue(null);
    });

    it('renders nothing while closed', () => {
        renderModal({ isOpen: false });

        expect(screen.queryByText('Add Management Information')).not.toBeInTheDocument();
    });

    it('renders the title and every field label when open', () => {
        renderModal();

        expect(screen.getByText('Add Management Information')).toBeInTheDocument();
        [
            'PAN / Passport',
            'Promoter Type',
            'First Name',
            'Last Name',
            'Salutation',
            'Full Name',
            'Date of Birth',
            'Qualification',
            'Occupation',
            'Email',
            'Mobile Number',
        ].forEach((label) => expect(screen.getByText(label, { selector: 'label, label *' })).toBeInTheDocument());
    });

    it('auto-fills a disabled full name from salutation, first and last name', async () => {
        renderModal();

        const fullName = screen.getByPlaceholderText('Auto-filled from Salutation, First & Last Name');
        expect(fullName).toBeDisabled();
        expect(fullName).toHaveValue('');

        type('Enter first name', 'John');
        type('Enter last name', 'Doe');
        await waitFor(() => expect(fullName).toHaveValue('John Doe'));

        await pickOption('salutation', 'Dr.');
        await waitFor(() => expect(fullName).toHaveValue('Dr. John Doe'));
    });

    it('offers the passed promoter types', async () => {
        renderModal();

        fireEvent.mouseDown(document.getElementById('relationship')!);

        expect(await screen.findByText('Proprietor', { selector: '.ant-select-item-option-content' })).toBeInTheDocument();
        expect(screen.getByText('Witness', { selector: '.ant-select-item-option-content' })).toBeInTheDocument();
    });

    it('cancels from the Cancel button', () => {
        renderModal();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('cancels from the close icon', () => {
        renderModal();

        fireEvent.click(document.querySelector('.ant-modal-close')!);

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('shows a loading Add button while saving', () => {
        renderModal({ isSaving: true });

        expect(screen.getByRole('button', { name: /Add/ })).toHaveClass('ant-btn-loading');
    });

    describe('validation', () => {
        it('shows every required message and does not save an empty form', async () => {
            renderModal();

            clickAdd();

            expect(await screen.findByText('Please enter PAN or Passport number')).toBeInTheDocument();
            [
                'Please select the promoter type',
                'Please enter the first name',
                'Please enter the last name',
                'Please select a salutation',
                'Please select the date of birth',
                'Please select the qualification',
                'Please select the occupation',
                'Please enter the email address',
                'Please enter the mobile number',
            ].forEach((message) => expect(screen.getByText(message)).toBeInTheDocument());
            expect(onSave).not.toHaveBeenCalled();
        });

        it('rejects a value that is neither a PAN nor a passport', async () => {
            renderModal();

            type('Enter PAN or Passport', 'ABC123');
            clickAdd();

            expect(
                await screen.findByText('Enter a valid PAN (e.g. ABCDE1234F) or Passport number (e.g. A1234567)')
            ).toBeInTheDocument();
        });

        it('rejects an under-18 date of birth, a bad email and a bad mobile', async () => {
            renderModal();

            type('Select date of birth', '01-01-2020');
            type('Enter email address', 'not-an-email');
            type('Enter 10-digit mobile number', '12345');
            clickAdd();

            expect(await screen.findByText('Person must be at least 18 years old')).toBeInTheDocument();
            expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
            expect(screen.getByText('Please enter a valid 10-digit mobile number')).toBeInTheDocument();
        });
    });

    describe('PAN verification', () => {
        it('verifies a PAN, prefills the names and shows a success toast and check mark', async () => {
            (verifyVendorPanApi as Mock).mockResolvedValue({
                first_name: 'John',
                middle_name: 'K',
                last_name: 'Doe',
                full_name: 'John K Doe',
            });
            renderModal();

            type('Enter PAN or Passport', 'abcde1234f');

            await waitFor(() => expect(verifyVendorPanApi).toHaveBeenCalledWith(42, 'corporate', 'ABCDE1234F'));
            await waitFor(() => expect(screen.getByPlaceholderText('Enter first name')).toHaveValue('John K'));
            expect(screen.getByPlaceholderText('Enter last name')).toHaveValue('Doe');
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'PAN verified — John K Doe', variant: 'success' },
            });
            expect(document.querySelector('.anticon-check-circle')).toBeInTheDocument();
        });

        it('prefills only the last name when that is all the PAN record has', async () => {
            (verifyVendorPanApi as Mock).mockResolvedValue({ last_name: 'Doe' });
            renderModal();

            type('Enter PAN or Passport', 'ABCDE1234F');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'PAN verified — Doe', variant: 'success' },
                })
            );
            expect(screen.getByPlaceholderText('Enter first name')).toHaveValue('');
            expect(screen.getByPlaceholderText('Enter last name')).toHaveValue('Doe');
        });

        it('shows a spinner while verifying', async () => {
            (verifyVendorPanApi as Mock).mockReturnValue(new Promise(() => {}));
            renderModal();

            type('Enter PAN or Passport', 'ABCDE1234F');

            await waitFor(() => expect(document.querySelector('.anticon-loading')).toBeInTheDocument());
        });

        it('shows an error toast when the PAN cannot be verified', async () => {
            renderModal();

            type('Enter PAN or Passport', 'ABCDE1234F');

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith({
                    type: 'api/showToast',
                    payload: { description: 'Could not verify this PAN', variant: 'error' },
                })
            );
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        it('stops the spinner silently when the request rejects', async () => {
            (verifyVendorPanApi as Mock).mockRejectedValue(new Error('fail'));
            renderModal();

            type('Enter PAN or Passport', 'ABCDE1234F');

            await waitFor(() => expect(verifyVendorPanApi).toHaveBeenCalled());
            await waitFor(() => expect(document.querySelector('.anticon-loading')).not.toBeInTheDocument());
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        it('does not verify a passport number', async () => {
            renderModal();

            type('Enter PAN or Passport', 'A1234567');

            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });
            expect(verifyVendorPanApi).not.toHaveBeenCalled();
        });

        it('does not verify without a user id or role', async () => {
            renderModal({ userId: undefined, role: undefined });

            type('Enter PAN or Passport', 'ABCDE1234F');

            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });
            expect(verifyVendorPanApi).not.toHaveBeenCalled();
        });
    });

    describe('submit', () => {
        it('saves a PAN director with the dob converted to YYYY-MM-DD', async () => {
            renderModal();

            await fillValidForm('ABCDE1234F');
            clickAdd();

            await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
            expect(onSave).toHaveBeenCalledWith({
                salutation: 'Mr.',
                first_name: 'John',
                last_name: 'Doe',
                dob: '1990-08-15',
                qualification: 'Diploma',
                occupation: 'Professional',
                relationship: 'Proprietor',
                email: 'john@peko.in',
                mobile: '9876543210',
                isd_code: '91',
                pan: 'ABCDE1234F',
            });
        });

        it('saves a passport director under passport_number', async () => {
            renderModal();

            await fillValidForm('A1234567');
            clickAdd();

            await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
            const saved = onSave.mock.calls[0][0];
            expect(saved.passport_number).toBe('A1234567');
            expect(saved).not.toHaveProperty('pan');
        });
    });
});
