import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import RequestCallbackModal from '../../components/RequestCallbackModal';

const { dispatchMock, createLeadMock, getCatalogMock } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    createLeadMock: vi.fn(),
    getCatalogMock: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel({ reducer: { auth: { id: 9, role: 'corporate' } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../api', () => ({
    createLead: createLeadMock,
    getCatalog: getCatalogMock,
}));

const CATALOG = {
    data: [
        { id: 11, service_name: 'Private Limited Company', variant_name: 'Standard', status: true, sortOrder: 2 },
        { id: 12, service_name: 'Proprietorship', status: true, sortOrder: 1 },
        { id: 13, service_name: 'Trademark Filing', status: true },
        { id: 14, service_name: 'LLP Registration', status: false },
    ],
};

const fill = (placeholder: string, value: string) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

const fillValid = () => {
    fill('Enter your full name', 'Asha Rao');
    fill('Enter your email', 'asha@example.com');
    fill('10-digit mobile number', '9876543210');
};

const submit = () => fireEvent.click(screen.getByRole('button', { name: /request callback/i }));

describe('RequestCallbackModal', () => {
    const onClose = vi.fn();

    beforeEach(() => {
        dispatchMock.mockReset();
        createLeadMock.mockReset();
        getCatalogMock.mockReset().mockResolvedValue(CATALOG);
        onClose.mockReset();
    });

    it('does not load the catalog while closed', () => {
        render(<RequestCallbackModal open={false} onClose={onClose} />);
        expect(getCatalogMock).not.toHaveBeenCalled();
    });

    it('loads the catalog once when opened and only lists active BR services, sorted', async () => {
        const { rerender } = render(<RequestCallbackModal open onClose={onClose} />);
        await waitFor(() =>
            expect(getCatalogMock).toHaveBeenCalledWith({ userId: 9, userType: 'corporate' })
        );

        fireEvent.mouseDown(screen.getByRole('combobox'));
        const opts = await screen.findAllByRole('option');
        expect(opts).toHaveLength(2);
        expect(screen.getAllByText('Proprietorship').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Private Limited Company — Standard').length).toBeGreaterThan(0);
        expect(screen.queryByText('Trademark Filing')).not.toBeInTheDocument();
        expect(screen.queryByText('LLP Registration')).not.toBeInTheDocument();

        // Closing and reopening must not refetch once options are loaded.
        rerender(<RequestCallbackModal open={false} onClose={onClose} />);
        rerender(<RequestCallbackModal open onClose={onClose} />);
        await act(async () => {
            await Promise.resolve();
        });
        expect(getCatalogMock).toHaveBeenCalledTimes(1);
    });

    it('blocks submission when required fields are invalid', async () => {
        render(<RequestCallbackModal open onClose={onClose} />);
        fill('Enter your full name', 'Asha Rao');
        fill('Enter your email', 'not-an-email');
        fill('10-digit mobile number', '1234567890');
        submit();
        expect(await screen.findByText('Please enter a valid email address')).toBeInTheDocument();
        expect(screen.getByText('Please enter a valid 10-digit mobile number')).toBeInTheDocument();
        expect(createLeadMock).not.toHaveBeenCalled();
    });

    it('creates the lead with the entered values and the chosen catalog id, then toasts success and closes', async () => {
        createLeadMock.mockResolvedValue({ leadId: 1 });
        render(<RequestCallbackModal open onClose={onClose} />);
        await waitFor(() => expect(getCatalogMock).toHaveBeenCalled());
        fillValid();
        fireEvent.mouseDown(screen.getByRole('combobox'));
        fireEvent.click((await screen.findAllByText('Proprietorship')).at(-1) as HTMLElement);
        submit();

        await waitFor(() =>
            expect(createLeadMock).toHaveBeenCalledWith({
                userId: 9,
                userType: 'corporate',
                name: 'Asha Rao',
                email: 'asha@example.com',
                mobile: '9876543210',
                catalogId: '12',
            })
        );
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({
                    description: 'Request received — our startup expert will call you back shortly.',
                    variant: 'success',
                })
            )
        );
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('sends catalogId undefined when no service is picked', async () => {
        createLeadMock.mockResolvedValue(true);
        render(<RequestCallbackModal open onClose={onClose} />);
        fillValid();
        submit();
        await waitFor(() =>
            expect(createLeadMock).toHaveBeenCalledWith(expect.objectContaining({ catalogId: undefined }))
        );
    });

    it('shows an error toast and stays open when the lead fails', async () => {
        createLeadMock.mockResolvedValue(false);
        render(<RequestCallbackModal open onClose={onClose} />);
        fillValid();
        submit();
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({
                    description: 'Could not submit your request. Please try again.',
                    variant: 'error',
                })
            )
        );
        expect(onClose).not.toHaveBeenCalled();
    });
});
