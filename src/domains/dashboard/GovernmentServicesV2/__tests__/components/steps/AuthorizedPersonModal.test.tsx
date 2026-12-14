import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import { verifyVendorPanApi } from '../../../apis';
import AuthorizedPersonModal from '../../../components/steps/AuthorizedPersonModal';
import { GstAuthorizedPerson } from '../../../types';

// antd Modal + Select/DatePicker renders are slow when the suite runs under parallel load.
vi.setConfig({ testTimeout: 30000 });

const USER_ROLE = 'corporate';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../../apis', () => ({
    verifyVendorPanApi: vi.fn(),
}));

type PersonFields = Omit<GstAuthorizedPerson, 'key'>;

const mockDispatch = vi.fn();
const onClose = vi.fn();
const onSubmit = vi.fn();

const EXISTING: PersonFields = {
    salutation: 'Mr.',
    fullName: 'John Doe',
    pan: 'ABCDE1234F',
    dob: '01-01-1990',
    mobile: '9876543210',
    email: 'john@x.com',
    relationship: 'Director',
};

const renderModal = (props: Partial<Parameters<typeof AuthorizedPersonModal>[0]> = {}) =>
    render(
        <AuthorizedPersonModal
            open
            initialValues={null}
            userId={1}
            role={USER_ROLE}
            onClose={onClose}
            onSubmit={onSubmit}
            {...props}
        />
    );

const panInput = () => screen.getByPlaceholderText('e.g., ABCDE1234F') as HTMLInputElement;
const nameInput = () => screen.getByPlaceholderText('Enter full name') as HTMLInputElement;

describe('AuthorizedPersonModal', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (verifyVendorPanApi as Mock).mockResolvedValue(null);
    });

    it('renders nothing when closed', () => {
        renderModal({ open: false });

        expect(screen.queryByText('Add Authorized Person')).not.toBeInTheDocument();
    });

    it('renders an empty add form with all fields', () => {
        renderModal();

        expect(screen.getByText('Add Authorized Person')).toBeInTheDocument();
        ['Salutation', 'PAN Number', 'Full Name', 'Date of Birth', 'Mobile Number', 'Email', 'Relationship'].forEach(
            (text) => expect(screen.getByText(text, { selector: 'label, label *' })).toBeInTheDocument()
        );
        expect(panInput().value).toBe('');
        expect(screen.getByRole('button', { name: 'Add Person' })).toBeInTheDocument();
    });

    it('prefills the form in edit mode', () => {
        renderModal({ initialValues: EXISTING });

        expect(screen.getByText('Edit Authorized Person')).toBeInTheDocument();
        expect(nameInput().value).toBe('John Doe');
        expect(panInput().value).toBe('ABCDE1234F');
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('shows validation errors and does not submit an empty form', async () => {
        renderModal();

        fireEvent.click(screen.getByRole('button', { name: 'Add Person' }));

        expect(await screen.findByText('Please enter the full name')).toBeInTheDocument();
        expect(screen.getByText('Please select a salutation')).toBeInTheDocument();
        expect(screen.getByText('Please select a relationship')).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
    });

    it('submits valid values and closes', async () => {
        (verifyVendorPanApi as Mock).mockResolvedValue({ data: { full_name: 'John Doe' } });
        renderModal({ initialValues: EXISTING });

        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(EXISTING));
        expect(onClose).toHaveBeenCalled();
    });

    it('closes on Cancel', () => {
        renderModal();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onClose).toHaveBeenCalled();
    });

    it('verifies a complete PAN, prefills the full name and shows a success toast', async () => {
        (verifyVendorPanApi as Mock).mockResolvedValue({ data: { full_name: 'Jane Roe' } });
        const { container } = renderModal();

        fireEvent.change(panInput(), { target: { value: 'pqrst6789k' } });

        await waitFor(() => expect(nameInput().value).toBe('Jane Roe'));
        expect(verifyVendorPanApi).toHaveBeenCalledWith(1, 'corporate', 'PQRST6789K');
        expect(mockDispatch).toHaveBeenCalledWith({
            type: 'api/showToast',
            payload: { description: 'PAN verified — Jane Roe', variant: 'success' },
        });
        expect(container.ownerDocument.querySelector('.anticon-check-circle')).toBeInTheDocument();
    });

    it('shows an error toast when the PAN cannot be verified', async () => {
        (verifyVendorPanApi as Mock).mockResolvedValue(null);
        renderModal();

        fireEvent.change(panInput(), { target: { value: 'PQRST6789K' } });

        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Could not verify this PAN', variant: 'error' },
            })
        );
        expect(nameInput().value).toBe('');
        expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
    });

    it('does not verify an incomplete PAN', () => {
        renderModal();

        fireEvent.change(panInput(), { target: { value: 'PQRST' } });

        expect(verifyVendorPanApi).not.toHaveBeenCalled();
    });

    it('does not verify without a user id or role', () => {
        renderModal({ userId: undefined, role: undefined });

        fireEvent.change(panInput(), { target: { value: 'PQRST6789K' } });

        expect(verifyVendorPanApi).not.toHaveBeenCalled();
    });

    it('shows a loading suffix while verifying and swallows a rejected verification', async () => {
        let rejectVerify: (reason: unknown) => void = () => {};
        (verifyVendorPanApi as Mock).mockImplementation(
            () =>
                new Promise((_, reject) => {
                    rejectVerify = reject;
                })
        );
        renderModal();

        fireEvent.change(panInput(), { target: { value: 'PQRST6789K' } });
        expect(await screen.findByRole('img', { name: 'loading' })).toBeInTheDocument();

        rejectVerify(new Error('network'));
        await waitFor(() => expect(screen.queryByRole('img', { name: 'loading' })).not.toBeInTheDocument());
        expect(mockDispatch).not.toHaveBeenCalled();
    });
});
