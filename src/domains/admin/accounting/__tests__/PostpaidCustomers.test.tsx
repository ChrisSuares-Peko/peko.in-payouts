import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { downloadPostpaidCustomers, getPostpaidCustomers } from '../api/postpaidCustomers';
import PostpaidCustomers from '../pages/PostpaidCustomers';
import { PostpaidCustomerRow } from '../types/postpaidCustomers';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => vi.fn(),
}));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('../api/postpaidCustomers', () => ({
    getPostpaidCustomers: vi.fn(),
    downloadPostpaidCustomers: vi.fn(),
}));
vi.mock('@src/domains/admin/users/hooks/usePartnersForCorporate', () => ({
    default: () => ({
        partnerData: [
            { value: 'default', label: 'Default' },
            { value: 88, label: 'Northline' },
        ],
    }),
}));

const STATE = { reducer: { auth: { role: 'system_user', id: 7 } } };

const OWING: PostpaidCustomerRow = {
    corporateId: 412,
    credentialId: 105,
    name: 'Acme Traders',
    username: '100000105',
    status: 'active',
    creditLimit: 500000,
    available: 437000,
    closedCount: 3,
    settledAmount: 128000,
    billedUnpaid: 48000,
    unbilledSpend: 15000,
    advanceCredit: 0,
    outstanding: 63000,
    activatedAt: '2026-08-12',
    nextBillOn: '2027-01-12',
};

const PAID_AHEAD: PostpaidCustomerRow = {
    ...OWING,
    corporateId: 413,
    credentialId: 106,
    name: 'Bolt Logistics',
    username: '100000106',
    status: 'frozen',
    closedCount: 1,
    settledAmount: 20000,
    billedUnpaid: 0,
    unbilledSpend: 2000,
    advanceCredit: 5000,
    outstanding: 0,
};

const DATE = 'YYYY-MM-DD';
const FROM = dayjs().subtract(1, 'month').format(DATE);
const TO = dayjs().format(DATE);

const renderPage = (search = '') =>
    render(
        <MemoryRouter initialEntries={[`/system-user/accounting/postpaid-customers${search}`]}>
            <PostpaidCustomers />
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
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(STATE));
    (getPostpaidCustomers as Mock).mockResolvedValue({
        entries: [OWING, PAID_AHEAD],
        recordsTotal: 2,
        totals: { outstanding: 63000, billedUnpaid: 48000, unbilledSpend: 17000 },
    });
    (downloadPostpaidCustomers as Mock).mockResolvedValue(new Blob(['x']));
});

describe('Postpaid Customers', () => {
    it('lists every company on Postpaid with its limit, what it settled and what it owes', async () => {
        renderPage();

        expect(await screen.findByText('Acme Traders')).toBeInTheDocument();
        expect(getPostpaidCustomers).toHaveBeenCalledWith({
            userId: 7,
            userType: 'system_user',
            page: 1,
            itemsPerPage: 10,
            from: FROM,
            to: TO,
            searchText: '',
            status: undefined,
            settled: undefined,
            partnerId: undefined,
        });
        expect(screen.getByText('Acme Traders').closest('a')).toHaveAttribute(
            'href',
            '/system-user/accounting/subscribers/105/postpaid'
        );
        expect(screen.getByText('100000105')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Frozen')).toBeInTheDocument();
        expect(
            screen.getByText(
                content =>
                    content.startsWith('2 customers') &&
                    content.includes('Outstanding ₹ 63,000') &&
                    content.includes('Billed & unpaid ₹ 48,000') &&
                    content.includes('Unbilled spend ₹ 17,000')
            )
        ).toBeInTheDocument();
    });

    it('opens with the owes-something filter the dashboard card asked for', async () => {
        renderPage('?settled=outstanding');

        await screen.findByText('Acme Traders');
        expect(getPostpaidCustomers).toHaveBeenCalledWith(
            expect.objectContaining({ settled: 'outstanding' })
        );
    });

    it('filters by account status and goes back to the first page', async () => {
        renderPage();
        await screen.findByText('Acme Traders');

        const statusInput = screen
            .getAllByLabelText('Account Status')
            .find(node => node.tagName === 'INPUT') as HTMLInputElement;
        fireEvent.mouseDown(statusInput);
        fireEvent.click(await screen.findByTitle('Suspended'));

        await waitFor(() =>
            expect(getPostpaidCustomers).toHaveBeenLastCalledWith(
                expect.objectContaining({ page: 1, status: 'suspended' })
            )
        );
    });

    it('exports the list as filtered', async () => {
        renderPage();
        await screen.findByText('Acme Traders');

        fireEvent.click(screen.getByText('Export Excel').closest('button') as HTMLButtonElement);

        await waitFor(() =>
            expect(downloadPostpaidCustomers).toHaveBeenCalledWith({
                userId: 7,
                userType: 'system_user',
                format: 'excel',
                from: FROM,
                to: TO,
                searchText: '',
                status: undefined,
                settled: undefined,
                partnerId: undefined,
            })
        );
    });
});
