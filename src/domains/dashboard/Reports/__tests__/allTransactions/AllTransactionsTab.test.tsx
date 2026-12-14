import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    downloadAllTransactionDocument,
    exportAllTransactions,
    getAllTransactions,
} from '../../allTransactions/api';
import AllTransactionsTab from '../../allTransactions/components/AllTransactionsTab';
import { AllTransactionEntry } from '../../allTransactions/types';

const dispatch = vi.fn();

vi.mock('../../allTransactions/api', () => ({
    getAllTransactions: vi.fn(),
    exportAllTransactions: vi.fn(),
    downloadAllTransactionDocument: vi.fn(),
}));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn(payload => ({ type: 'showToast', payload })),
}));
vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(selector =>
        selector({ reducer: { auth: { role: 'corporate', id: 7 } } })
    ),
    useAppDispatch: () => dispatch,
}));

const SERVICE: AllTransactionEntry = {
    id: 1,
    corporateTxnId: '1787561688848',
    transactionDate: '2026-10-05T04:30:00.000Z',
    type: 'SERVICE',
    category: 'Telecom Payments',
    service: 'Airtel Prepaid',
    billingType: null,
    accountNo: '9876543210',
    userName: 'Ravi',
    amount: 1199,
    paymentMode: 'UPI',
    status: 'SUCCESS',
    statusLabel: 'Success',
    hasInvoice: true,
    hasReceipt: true,
};

const SUBSCRIPTION: AllTransactionEntry = {
    id: 2,
    corporateTxnId: '1787561688999',
    transactionDate: '2026-10-06T04:30:00.000Z',
    type: 'SUBSCRIPTION',
    category: 'Subscription',
    service: 'Peko Growth',
    billingType: 'Annually',
    accountNo: null,
    userName: null,
    amount: 11999,
    paymentMode: 'Bank Transfer',
    status: 'SUCCESS',
    statusLabel: 'Success',
    hasInvoice: false,
    hasReceipt: true,
};

const FAILED: AllTransactionEntry = {
    ...SERVICE,
    id: 3,
    corporateTxnId: '1787561689000',
    service: 'Jio Prepaid',
    accountNo: null,
    userName: null,
    amount: 499,
    paymentMode: 'Wallet',
    status: 'FAILED',
    statusLabel: 'Failed',
    hasInvoice: false,
    hasReceipt: false,
};

const page = (entries: AllTransactionEntry[], recordsTotal = entries.length) => ({
    entries,
    recordsTotal,
    page: 1,
    itemsPerPage: 10,
});

const INITIAL_FILTERS = {
    userId: 7,
    userType: 'corporate',
    from: '2026-10-01',
    to: '2026-11-01',
    searchText: '',
    category: 'all',
    filter: '',
    sort: 'DESC',
    sortField: '',
    page: 1,
    itemsPerPage: 10,
};

const CATEGORIES = [
    { value: 'all', label: 'All' },
    { value: 'Travel', label: 'Travel' },
    { value: 'Telecom Payments', label: 'Telecom Payments' },
];

const renderTab = () =>
    render(
        <AllTransactionsTab
            initialFrom="2026-10-01"
            initialTo="2026-11-01"
            categories={CATEGORIES}
        />
    );

beforeEach(() => {
    vi.clearAllMocks();
    (getAllTransactions as any).mockResolvedValue(page([SERVICE, SUBSCRIPTION, FAILED]));
});

describe('AllTransactionsTab', () => {
    it('lists service and subscription orders in one table from the last month', async () => {
        renderTab();

        expect(await screen.findByText('Airtel Prepaid')).toBeInTheDocument();
        expect(getAllTransactions).toHaveBeenCalledWith(INITIAL_FILTERS);
        expect(screen.getAllByText('Telecom Payments', { selector: 'td' })).toHaveLength(2);
        expect(screen.getByText('9876543210')).toBeInTheDocument();
        expect(screen.getByText('Ravi')).toBeInTheDocument();
        expect(screen.getByText('₹ 1,199.00')).toBeInTheDocument();
        expect(screen.getByText('UPI')).toBeInTheDocument();
        expect(screen.getByText('Peko Growth')).toBeInTheDocument();
        expect(screen.getByText('Subscription')).toBeInTheDocument();
        expect(screen.getByText('Annually')).toBeInTheDocument();
        expect(screen.getByText('₹ 11,999.00')).toBeInTheDocument();
        expect(screen.getByText('Bank Transfer')).toBeInTheDocument();
        expect(screen.getAllByText('Success')).toHaveLength(2);
        expect(screen.getByText('Failed')).toBeInTheDocument();
        expect(screen.getAllByText('Not available')).toHaveLength(2);
    });

    it('offers an invoice only when one is stored and no document for a failed order', async () => {
        renderTab();
        await screen.findByText('Airtel Prepaid');

        expect(screen.getByLabelText('Download invoice for 1787561688848')).toBeInTheDocument();
        expect(screen.getByLabelText('Download receipt for 1787561688848')).toBeInTheDocument();
        expect(screen.queryByLabelText('Download invoice for 1787561688999')).toBeNull();
        expect(screen.getByLabelText('Download receipt for 1787561688999')).toBeInTheDocument();
        expect(screen.queryByLabelText('Download receipt for 1787561689000')).toBeNull();
    });

    it('downloads the document of the row clicked', async () => {
        (downloadAllTransactionDocument as any).mockResolvedValue({
            pdfBuffer: { data: [0x25, 0x50, 0x44, 0x46] },
            label: 'Invoice-on-Platform-Fee',
        });
        renderTab();

        const button = await screen.findByLabelText('Download invoice for 1787561688848');
        expect(button.className).toContain('!text-brandColor');
        fireEvent.click(button);

        await waitFor(() =>
            expect(saveAs).toHaveBeenCalledWith(
                expect.any(Blob),
                'Invoice-on-Platform-Fee-1787561688848.pdf'
            )
        );
        expect(downloadAllTransactionDocument).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            corporateTxnId: '1787561688848',
            document: 'invoice',
        });
    });

    it('narrows to subscriptions from the category select, which also lists the service categories', async () => {
        const { container } = renderTab();
        await screen.findByText('Airtel Prepaid');

        fireEvent.mouseDown(container.querySelector('.ant-select-selector') as Element);
        expect(await screen.findByText('Services')).toBeInTheDocument();
        expect(screen.getByText('Travel')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Subscriptions'));

        await waitFor(() =>
            expect(getAllTransactions).toHaveBeenLastCalledWith(
                expect.objectContaining({ category: 'subscription', page: 1 })
            )
        );
    });

    it('sorts on the server when a column header is clicked', async () => {
        renderTab();
        await screen.findByText('Airtel Prepaid');

        fireEvent.click(screen.getAllByText('Amount', { selector: '.ant-table-column-title' })[0]);

        await waitFor(() =>
            expect(getAllTransactions).toHaveBeenLastCalledWith(
                expect.objectContaining({ sortField: 'amountInINR', sort: 'ASC', page: 1 })
            )
        );
    });

    it('filters by status on the server from the column filter', async () => {
        const { container } = renderTab();
        await screen.findByText('Airtel Prepaid');

        fireEvent.click(container.querySelector('.ant-table-filter-trigger') as Element);
        fireEvent.click(await screen.findByText('In Progress'));
        fireEvent.click(screen.getByText('OK'));

        await waitFor(() =>
            expect(getAllTransactions).toHaveBeenLastCalledWith(
                expect.objectContaining({ filter: 'PENDING', page: 1 })
            )
        );
    });

    it('searches from the first page', async () => {
        renderTab();
        await screen.findByText('Airtel Prepaid');

        fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'jio' } });

        await waitFor(
            () =>
                expect(getAllTransactions).toHaveBeenLastCalledWith(
                    expect.objectContaining({ searchText: 'jio', page: 1 })
                ),
            { timeout: 2000 }
        );
    });

    it('carries the Transactions header: title, Excel, CSV and PDF, category, dates and search', async () => {
        renderTab();
        await screen.findByText('Airtel Prepaid');

        expect(screen.getByText('All Transactions', { selector: 'h4' })).toBeInTheDocument();
        expect(screen.getByText('Excel')).toBeInTheDocument();
        expect(screen.getByText('CSV')).toBeInTheDocument();
        expect(screen.getByText('PDF')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    });

    it('exports the list with the filters shown', async () => {
        (exportAllTransactions as any).mockResolvedValue(new Blob(['x']));
        renderTab();
        await screen.findByText('Airtel Prepaid');

        fireEvent.click(screen.getByText('CSV'));

        await waitFor(() =>
            expect(exportAllTransactions).toHaveBeenCalledWith({
                ...INITIAL_FILTERS,
                format: 'csv',
            })
        );
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            'All Transactions 2026-10-01 to 2026-11-01.csv'
        );
    });

    it('says so when there are no transactions for the dates', async () => {
        (getAllTransactions as any).mockResolvedValue(page([]));
        renderTab();

        expect(await screen.findByText('No transactions for these dates')).toBeInTheDocument();
    });

    it('pages on the right under the table, like the Transactions tab', async () => {
        (getAllTransactions as any).mockResolvedValue(page([SERVICE, SUBSCRIPTION], 31));
        const { container } = renderTab();
        await screen.findByText('Airtel Prepaid');

        const pagers = container.querySelectorAll('.ant-pagination');
        expect(pagers).toHaveLength(1);
        expect(pagers[0].className).toContain('text-end');
        expect(container.querySelector('.ant-table-pagination')).toBeNull();

        fireEvent.click(screen.getByTitle('2'));

        await waitFor(() =>
            expect(getAllTransactions).toHaveBeenLastCalledWith(
                expect.objectContaining({ page: 2 })
            )
        );
    });
});
