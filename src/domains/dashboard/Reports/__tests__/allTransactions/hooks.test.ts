import { act, renderHook, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import {
    downloadAllTransactionDocument,
    exportAllTransactions,
    getAllTransactions,
} from '../../allTransactions/api';
import useAllTransactionDownload from '../../allTransactions/hooks/useAllTransactionDownload';
import useAllTransactions from '../../allTransactions/hooks/useAllTransactions';
import useAllTransactionsExport from '../../allTransactions/hooks/useAllTransactionsExport';
import { AllTransactionEntry, AllTransactionFilters } from '../../allTransactions/types';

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

const PDF_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d];

const FILTERS: AllTransactionFilters = {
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

const ENTRY: AllTransactionEntry = {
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

beforeEach(() => vi.clearAllMocks());

describe('useAllTransactions', () => {
    it('reads the first page for the signed-in corporate and keeps the count', async () => {
        (getAllTransactions as any).mockResolvedValue({
            entries: [ENTRY],
            recordsTotal: 31,
            page: 1,
            itemsPerPage: 10,
        });

        const { result } = renderHook(() => useAllTransactions(FILTERS));

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(getAllTransactions).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            ...FILTERS,
        });
        expect(result.current.entries).toEqual([ENTRY]);
        expect(result.current.total).toBe(31);
    });

    it('reads again when a filter changes', async () => {
        (getAllTransactions as any).mockResolvedValue({
            entries: [],
            recordsTotal: 0,
            page: 1,
            itemsPerPage: 10,
        });
        const { result } = renderHook(() => useAllTransactions(FILTERS));
        await waitFor(() => expect(result.current.loading).toBe(false));

        act(() =>
            result.current.setFilters(prev => ({ ...prev, category: 'subscription', page: 1 }))
        );

        await waitFor(() =>
            expect(getAllTransactions).toHaveBeenLastCalledWith({
                userId: 7,
                userType: 'corporate',
                ...FILTERS,
                category: 'subscription',
            })
        );
    });

    it('shows an empty list when the transactions cannot be read', async () => {
        (getAllTransactions as any).mockResolvedValue(false);

        const { result } = renderHook(() => useAllTransactions(FILTERS));

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.entries).toEqual([]);
        expect(result.current.total).toBe(0);
    });
});

describe('useAllTransactionDownload', () => {
    it('saves the invoice under the label the server gives it', async () => {
        (downloadAllTransactionDocument as any).mockResolvedValue({
            pdfBuffer: { data: PDF_BYTES },
            label: 'Invoice-on-Platform-Fee',
        });
        const { result } = renderHook(() => useAllTransactionDownload());

        await act(() => result.current.download(ENTRY, 'invoice'));

        expect(downloadAllTransactionDocument).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            corporateTxnId: '1787561688848',
            document: 'invoice',
        });
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            'Invoice-on-Platform-Fee-1787561688848.pdf'
        );
        expect(result.current.downloading).toBeNull();
    });

    it('saves a receipt as Receipt and an unlabelled invoice as Invoice', async () => {
        (downloadAllTransactionDocument as any).mockResolvedValue({
            pdfBuffer: { data: PDF_BYTES },
        });
        const { result } = renderHook(() => useAllTransactionDownload());

        await act(() => result.current.download(ENTRY, 'receipt'));
        await act(() => result.current.download(ENTRY, 'invoice'));

        expect(saveAs).toHaveBeenNthCalledWith(1, expect.any(Blob), 'Receipt-1787561688848.pdf');
        expect(saveAs).toHaveBeenNthCalledWith(2, expect.any(Blob), 'Invoice-1787561688848.pdf');
    });

    it('also saves every extra invoice that is a PDF', async () => {
        (downloadAllTransactionDocument as any).mockResolvedValue({
            pdfBuffer: { data: PDF_BYTES },
            label: 'Invoice-on-Platform-Fee',
            additionalInvoices: [
                { label: 'Plan-Tax-Invoice', pdfBuffer: { data: PDF_BYTES } },
                { label: 'Broken', pdfBuffer: { data: [0x3c, 0x68] } },
            ],
        });
        const { result } = renderHook(() => useAllTransactionDownload());

        await act(() => result.current.download(ENTRY, 'invoice'));

        expect(saveAs).toHaveBeenCalledTimes(2);
        expect(saveAs).toHaveBeenLastCalledWith(
            expect.any(Blob),
            'Plan-Tax-Invoice-1787561688848.pdf'
        );
    });

    it('marks the document being downloaded while it runs', async () => {
        let finish: (value: unknown) => void = () => undefined;
        (downloadAllTransactionDocument as any).mockReturnValue(
            new Promise(resolve => {
                finish = resolve;
            })
        );
        const { result } = renderHook(() => useAllTransactionDownload());

        let pending: Promise<void> = Promise.resolve();
        act(() => {
            pending = result.current.download(ENTRY, 'receipt');
        });
        expect(result.current.downloading).toEqual({
            corporateTxnId: '1787561688848',
            document: 'receipt',
        });

        await act(async () => {
            finish(false);
            await pending;
        });
        expect(result.current.downloading).toBeNull();
    });

    it.each([
        ['the download fails', false],
        ['the file is not a PDF', { pdfBuffer: { data: [0x3c, 0x68] }, label: 'Invoice' }],
    ])('never saves a file when %s and says so', async (_case, response) => {
        (downloadAllTransactionDocument as any).mockResolvedValue(response);
        const { result } = renderHook(() => useAllTransactionDownload());

        await act(() => result.current.download(ENTRY, 'invoice'));

        expect(saveAs).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' }));
    });
});

describe('useAllTransactionsExport', () => {
    it('saves the filtered list as an Excel file named by the period', async () => {
        const blob = new Blob(['x']);
        (exportAllTransactions as any).mockResolvedValue(blob);
        const { result } = renderHook(() => useAllTransactionsExport(FILTERS, 3));

        await act(() => result.current.exportAs('excel'));

        expect(exportAllTransactions).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            format: 'excel',
            ...FILTERS,
        });
        expect(saveAs).toHaveBeenCalledWith(blob, 'All Transactions 2026-10-01 to 2026-11-01.xlsx');
    });

    it.each([
        ['csv', 'csv'],
        ['pdf', 'pdf'],
    ] as const)('names a %s export with the %s extension', async (format, extension) => {
        (exportAllTransactions as any).mockResolvedValue(new Blob(['x']));
        const { result } = renderHook(() => useAllTransactionsExport(FILTERS, 3));

        await act(() => result.current.exportAs(format));

        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            `All Transactions 2026-10-01 to 2026-11-01.${extension}`
        );
    });

    it('does not ask for a file when nothing matches the filters', async () => {
        const { result } = renderHook(() => useAllTransactionsExport(FILTERS, 0));

        await act(() => result.current.exportAs('excel'));

        expect(exportAllTransactions).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith(
            expect.objectContaining({
                description: 'There are no transactions to export for these filters.',
            })
        );
    });

    it('says so when the export fails', async () => {
        (exportAllTransactions as any).mockResolvedValue(false);
        const { result } = renderHook(() => useAllTransactionsExport(FILTERS, 3));

        await act(() => result.current.exportAs('pdf'));

        expect(saveAs).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' }));
    });
});
