import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import {
    downloadPostpaidJournals,
    getPostpaidJournals,
    retryPostpaidJournal,
} from '../api/postpaidJournals';
import PostpaidJournals from '../pages/PostpaidJournals';
import { PostpaidJournalEntry } from '../types/postpaidJournals';

const { dispatchMock } = vi.hoisted(() => ({ dispatchMock: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => dispatchMock,
}));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('../api/postpaidJournals', () => ({
    getPostpaidJournals: vi.fn(),
    downloadPostpaidJournals: vi.fn(),
    retryPostpaidJournal: vi.fn(),
}));

const stateWith = (update: boolean) => ({
    reducer: {
        auth: { role: 'system_user', id: 7 },
        services: {
            services: {
                data: [
                    {
                        serviceCategory: 'Accounting',
                        hasAccess: true,
                        services: [
                            {
                                category: 'Operations',
                                hasAccess: true,
                                services: [
                                    {
                                        service: 'Postpaid Bills Journals',
                                        hasAccess: true,
                                        view: true,
                                        update,
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
    },
});

const POSTED = { state: 'posted' as const, note: null, detail: null };

const RECEIVED: PostpaidJournalEntry = {
    paymentId: '31',
    reference: 'PPP-31',
    valueDate: '2026-12-05',
    amount: 2373.75,
    bankReference: 'HDFC0000001234',
    status: 'success',
    subscriber: { credentialId: 105, name: 'Acme Traders', username: '100000105' },
    receipt: {
        recorded: true,
        journalDate: '2026-12-05',
        providerJournalId: '9001',
        ledgerAccountName: 'HDFC Current Account',
        amount: 2373.75,
        reason: null,
        attemptedAt: '2026-12-07T10:00:00.000Z',
    },
    reversal: null,
    receiptPosting: POSTED,
    reversalPosting: null,
    inBooks: true,
};

const NEVER_SENT: PostpaidJournalEntry = {
    ...RECEIVED,
    paymentId: '32',
    reference: 'PPP-32',
    amount: 500,
    bankReference: null,
    status: 'refunded',
    subscriber: { credentialId: 106, name: 'Bolt Logistics', username: '100000106' },
    receipt: null,
    reversal: null,
    receiptPosting: { state: 'notPosted', note: 'Not recorded yet', detail: null },
    reversalPosting: { state: 'notPosted', note: 'Waiting for the payment entry', detail: null },
    inBooks: false,
};

const DATE = 'YYYY-MM-DD';

const renderPage = () =>
    render(
        <MemoryRouter>
            <PostpaidJournals />
        </MemoryRouter>
    );

const realGetComputedStyle = window.getComputedStyle.bind(window);
beforeAll(() => {
    window.getComputedStyle = ((element: Element) =>
        realGetComputedStyle(element)) as typeof window.getComputedStyle;
    Object.defineProperty(window, 'innerWidth', { value: 1920, writable: true });
});

vi.setConfig({ testTimeout: 20000 });

beforeEach(() => {
    vi.clearAllMocks();
    const state = stateWith(true);
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(state));
    (getPostpaidJournals as Mock).mockResolvedValue({
        entries: [RECEIVED, NEVER_SENT],
        recordsTotal: 2,
    });
    (retryPostpaidJournal as Mock).mockResolvedValue({
        ok: true,
        data: { id: '32', inProgress: false, inBooks: true },
        message: 'Journal posted to the books',
    });
    (downloadPostpaidJournals as Mock).mockResolvedValue(new Blob(['x']));
});

describe('Postpaid Bills Journals', () => {
    it('lists last month’s Postpaid payments with the state of each entry', async () => {
        renderPage();

        expect(await screen.findByText('PPP-31')).toBeInTheDocument();
        expect(getPostpaidJournals).toHaveBeenCalledWith({
            userId: 7,
            userType: 'system_user',
            page: 1,
            itemsPerPage: 10,
            from: dayjs().subtract(1, 'month').format(DATE),
            to: dayjs().format(DATE),
            searchText: '',
            status: undefined,
        });
        expect(screen.getByText('Acme Traders').closest('a')).toHaveAttribute(
            'href',
            '/system-user/accounting/subscribers/105/postpaid'
        );
        expect(screen.getByText('HDFC0000001234')).toBeInTheDocument();
        expect(screen.getByText('Received')).toBeInTheDocument();
        expect(screen.getByText('Reversed')).toBeInTheDocument();
        expect(screen.getByText('Not recorded yet')).toBeInTheDocument();
        expect(screen.getByText('Waiting for the payment entry')).toBeInTheDocument();
    });

    it('opens a payment with its entries and their lines, and sends one not in the books again', async () => {
        renderPage();
        fireEvent.click(await screen.findByLabelText('View PPP-32'));

        expect(await screen.findByText('PPP-32 — Postpaid Bills Journal')).toBeInTheDocument();
        expect(screen.getAllByText('Payment Entry').length).toBeGreaterThan(1);
        expect(screen.getAllByText('Bank account set in Postpaid Settings')).toHaveLength(2);
        expect(screen.getAllByText('Subscribers Advance Account')).toHaveLength(2);

        fireEvent.click(screen.getByText('Retry Journal').closest('button') as HTMLButtonElement);

        await waitFor(() =>
            expect(retryPostpaidJournal).toHaveBeenCalledWith({
                userId: 7,
                userType: 'system_user',
                paymentId: '32',
            })
        );
        await waitFor(() => expect(getPostpaidJournals).toHaveBeenCalledTimes(2));
        expect(dispatchMock).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    description: 'Journal posted to the books',
                    variant: 'success',
                }),
            })
        );
    });

    it('offers no retry for a payment already in the books, and keeps a viewer from retrying', async () => {
        const viewer = stateWith(false);
        (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(viewer));
        renderPage();

        fireEvent.click(await screen.findByLabelText('View PPP-31'));
        expect(await screen.findByText('PPP-31 — Postpaid Bills Journal')).toBeInTheDocument();
        expect(screen.queryByText('Retry Journal')).not.toBeInTheDocument();
        expect(screen.getByText('9001')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('View PPP-32'));
        expect(await screen.findByText('PPP-32 — Postpaid Bills Journal')).toBeInTheDocument();
        expect(screen.getByText('Retry Journal').closest('button')).toBeDisabled();
    });

    it('exports the list as filtered', async () => {
        renderPage();
        await screen.findByText('PPP-31');

        fireEvent.click(screen.getByText('Export Excel').closest('button') as HTMLButtonElement);

        await waitFor(() =>
            expect(downloadPostpaidJournals).toHaveBeenCalledWith({
                userId: 7,
                userType: 'system_user',
                format: 'excel',
                from: dayjs().subtract(1, 'month').format(DATE),
                to: dayjs().format(DATE),
                searchText: '',
                status: undefined,
            })
        );
    });
});
