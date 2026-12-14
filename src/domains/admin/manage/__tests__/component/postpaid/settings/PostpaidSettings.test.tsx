import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidSettings from '../../../../component/postpaid/settings/PostpaidSettings';
import usePendingSettingsChange from '../../../../hooks/postpaid/usePendingSettingsChange';
import usePostpaidSettings from '../../../../hooks/postpaid/usePostpaidSettings';
import useUpdatePostpaidSettings from '../../../../hooks/postpaid/useUpdatePostpaidSettings';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 1, username: 'postpaid1' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../hooks/postpaid/usePostpaidSettings', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useUpdatePostpaidSettings', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/usePendingSettingsChange', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useLedgerAccounts', () => ({
    default: () => ({ accounts: [{ id: '4600', name: 'HDFC Current Account' }], isLoading: false }),
}));

const refetch = vi.fn();
const saveSettings = vi.fn();

const settings = {
    id: '1',
    tenantId: 'peko',
    paymentDays: 20,
    graceDays: 7,
    retryDays: [1, 3],
    eligibleServices: ['gift-card'],
    approvalLimit: '100000.00',
    lateFee: null,
    paymentMethods: ['autopay', 'bankTransfer'],
    bankAccount: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
};

const setHook = (over: Record<string, unknown> = {}) => {
    (usePostpaidSettings as unknown as Mock).mockReturnValue({
        settings,
        pendingApprovalId: null,
        isLoading: false,
        loadFailed: false,
        refetch,
        ...over,
    });
};

const renderPage = () =>
    render(
        <MemoryRouter>
            <PostpaidSettings />
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    setHook();
    (useUpdatePostpaidSettings as unknown as Mock).mockReturnValue({
        saveSettings,
        isSaving: false,
    });
    (usePendingSettingsChange as unknown as Mock).mockReturnValue(null);
    saveSettings.mockResolvedValue(true);
});

describe('PostpaidSettings', () => {
    it('shows the saved values in five groups with the bill-run preview', () => {
        renderPage();

        expect(screen.getByText('Billing')).toBeInTheDocument();
        expect(screen.getByText('Bank transfer account')).toBeInTheDocument();
        expect(screen.queryByText('Billing and autopay')).not.toBeInTheDocument();
        expect(screen.getByText('Overdue')).toBeInTheDocument();
        expect(screen.getByText('Approvals')).toBeInTheDocument();
        expect(screen.getAllByText('Eligible services').length).toBe(2);
        expect(screen.getByDisplayValue('20')).toBeInTheDocument();
        expect(screen.getByDisplayValue('7')).toBeInTheDocument();
        expect(screen.getByDisplayValue('100000')).toBeInTheDocument();
        expect(screen.queryByText(/last retry day/)).not.toBeInTheDocument();
        expect(screen.queryByText('Retry days')).not.toBeInTheDocument();
        expect(
            screen.getByText('Nothing changed yet. Edit a setting on the left to see it here.')
        ).toBeInTheDocument();
        expect(screen.getByText('Send changes for approval').closest('button')).toBeDisabled();
        expect(screen.getByText('How a bill runs')).toBeInTheDocument();
        expect(screen.getByText('Due date')).toBeInTheDocument();
        expect(screen.queryByText('Retry 2')).not.toBeInTheDocument();
        expect(screen.getByText('Grace ends')).toBeInTheDocument();
    });

    it('marks a changed field, lists it and sends the changes for approval', async () => {
        renderPage();

        fireEvent.change(screen.getByDisplayValue('7'), { target: { value: '9' } });

        expect(screen.getByText('Changed')).toBeInTheDocument();
        expect(screen.getByText('Was 7 days')).toBeInTheDocument();
        expect(screen.getByText('7 days → 9 days')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Send 1 change for approval'));

        await waitFor(() =>
            expect(saveSettings).toHaveBeenCalledWith(
                expect.objectContaining({
                    paymentDays: '20',
                    graceDays: '9',
                    retryDays: ['1', '3'],
                    eligibleServices: ['gift-card'],
                    approvalLimit: '100000',
                    lateFee: '',
                    paymentMethods: ['autopay', 'bankTransfer'],
                })
            )
        );
    });

    it('books the bank account to a ledger account picked from the Chart of Accounts', async () => {
        renderPage();

        const selector = document
            .querySelector('#bankLedgerAccount')
            ?.closest('.ant-select')
            ?.querySelector('.ant-select-selector') as HTMLElement;
        fireEvent.mouseDown(selector);
        fireEvent.click(await screen.findByText('HDFC Current Account'));

        expect(screen.getByText('Not set → HDFC Current Account')).toBeInTheDocument();
    });

    it('adds a service limit row and sends it with the changes', async () => {
        renderPage();

        expect(screen.getByText('Service limits')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Add a service limit'));
        fireEvent.change(screen.getAllByPlaceholderText('No cap')[1], {
            target: { value: '25000' },
        });
        fireEvent.change(screen.getByPlaceholderText('Leave empty for no ramp'), {
            target: { value: '30' },
        });
        fireEvent.change(screen.getByPlaceholderText('Share of the limit'), {
            target: { value: '50' },
        });

        expect(screen.getByText('None → 1 service')).toBeInTheDocument();
        expect(screen.getByText('Off → 30 days')).toBeInTheDocument();
        expect(screen.getByText('Off → 50% of the limit')).toBeInTheDocument();
    });

    it('discards the edits', () => {
        renderPage();

        fireEvent.change(screen.getByDisplayValue('7'), { target: { value: '9' } });
        fireEvent.click(screen.getByText('Discard changes'));

        expect(screen.getByDisplayValue('7')).toBeInTheDocument();
        expect(screen.queryByText('Changed')).not.toBeInTheDocument();
    });

    it('explains that nothing is configured yet and still offers the form', () => {
        setHook({ settings: null });
        renderPage();

        expect(screen.getByText(/not configured yet/i)).toBeInTheDocument();
        expect(screen.getByText('Send changes for approval')).toBeInTheDocument();
    });

    it('locks the form while a change is awaiting approval and shows the pending values', () => {
        setHook({ pendingApprovalId: '12' });
        (usePendingSettingsChange as unknown as Mock).mockReturnValue({
            id: '12',
            type: 'settings',
            referenceId: '1',
            payload: { tenantId: 'peko', values: { ...settings, graceDays: 5, lateFee: 500 } },
            amount: null,
            level: 1,
            status: 'pending',
            requestedBy: 'postpaid2',
            approvedBy: null,
            comments: null,
            decidedAt: null,
            createdAt: '2026-11-29T10:40:00.000Z',
        });
        renderPage();

        expect(screen.getByText('Settings change #12 is waiting for approval')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Grace days 7 → 5 · Late fee none → ₹ 500.00, sent by postpaid2 on 29 Nov 2026, 04:10 PM. Settings lock until it’s decided.'
            )
        ).toBeInTheDocument();
        expect(screen.getByText('View in approvals')).toHaveAttribute(
            'href',
            '/system-user/postpaid/approvals'
        );
        expect(screen.getByText('Waiting for approval')).toBeInTheDocument();
        expect(screen.getByText('7 days → 5 days')).toBeInTheDocument();
        expect(screen.getByText('None → ₹ 500.00')).toBeInTheDocument();
        expect(screen.getByDisplayValue('20')).toBeDisabled();
        expect(screen.queryByText('Send changes for approval')).not.toBeInTheDocument();
    });

    it('shows the validation message instead of sending an invalid form', async () => {
        renderPage();

        fireEvent.change(screen.getByDisplayValue('20'), { target: { value: '31' } });
        fireEvent.click(screen.getByText('Send 1 change for approval'));

        await waitFor(() =>
            expect(screen.getByText(/days to pay must be a whole number/i)).toBeInTheDocument()
        );
        expect(saveSettings).not.toHaveBeenCalled();
    });

    it('offers a retry when the settings could not be loaded', () => {
        setHook({ settings: null, loadFailed: true });
        renderPage();

        fireEvent.click(screen.getByText('Try again'));

        expect(refetch).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Send changes for approval')).not.toBeInTheDocument();
    });
});
