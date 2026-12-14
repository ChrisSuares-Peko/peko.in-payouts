import { act, renderHook, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import { downloadBill, exportBills, getBills } from '../../bills/api';
import useBillDownload from '../../bills/hooks/useBillDownload';
import useBills from '../../bills/hooks/useBills';
import useBillsExport from '../../bills/hooks/useBillsExport';
import { BillEntry } from '../../bills/types';

const dispatch = vi.fn();

vi.mock('../../bills/api', () => ({
    getBills: vi.fn(),
    downloadBill: vi.fn(),
    exportBills: vi.fn(),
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

const FILTERS = { from: '2026-10-01', to: '2026-11-01', searchText: '', page: 1, itemsPerPage: 10 };

const EXPORT_FILTERS = { from: '2026-10-01', to: '2026-11-01', searchText: 'elec' };

const BILL: BillEntry = {
    id: '12:pekoInvoice',
    orderId: 12,
    corporateTxnId: '1787561688848',
    transactionDate: '2026-10-05T10:00:00.000Z',
    service: 'Electricity Bill',
    document: 'pekoInvoice',
    kind: 'platformFeeInvoice',
    label: 'Platform Fee Invoice',
    documentNumber: 'PI-2026-0102',
    issuedDate: '2026-10-05',
    taxable: 21.19,
    gst: 3.81,
    total: 25,
};

beforeEach(() => vi.clearAllMocks());

describe('useBills', () => {
    it('reads the first page for the signed-in corporate and keeps the count', async () => {
        (getBills as any).mockResolvedValue({
            entries: [BILL],
            recordsTotal: 31,
            page: 1,
            itemsPerPage: 10,
        });

        const { result } = renderHook(() => useBills(FILTERS));

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(getBills).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', ...FILTERS });
        expect(result.current.entries).toEqual([BILL]);
        expect(result.current.total).toBe(31);
    });

    it('reads again when a filter changes', async () => {
        (getBills as any).mockResolvedValue({
            entries: [],
            recordsTotal: 0,
            page: 1,
            itemsPerPage: 10,
        });
        const { result } = renderHook(() => useBills(FILTERS));
        await waitFor(() => expect(result.current.loading).toBe(false));

        act(() => result.current.setFilters(prev => ({ ...prev, searchText: 'PI-26', page: 1 })));

        await waitFor(() =>
            expect(getBills).toHaveBeenLastCalledWith({
                userId: 7,
                userType: 'corporate',
                ...FILTERS,
                searchText: 'PI-26',
            })
        );
    });

    it('shows an empty list when the bills cannot be read', async () => {
        (getBills as any).mockResolvedValue(false);

        const { result } = renderHook(() => useBills(FILTERS));

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.entries).toEqual([]);
        expect(result.current.total).toBe(0);
    });
});

describe('useBillDownload', () => {
    it('saves the bill as a PDF named by its label and reference', async () => {
        (downloadBill as any).mockResolvedValue({
            pdfBuffer: { data: PDF_BYTES },
            label: 'Platform-Fee-Invoice',
        });
        const { result } = renderHook(() => useBillDownload());

        await act(() => result.current.download(BILL));

        expect(downloadBill).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            orderId: 12,
            document: 'pekoInvoice',
        });
        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            'Platform-Fee-Invoice-1787561688848.pdf'
        );
        expect(result.current.downloadingId).toBeNull();
    });

    it('marks the row being downloaded while it runs', async () => {
        let finish: (value: unknown) => void = () => undefined;
        (downloadBill as any).mockReturnValue(
            new Promise(resolve => {
                finish = resolve;
            })
        );
        const { result } = renderHook(() => useBillDownload());

        let pending: Promise<void> = Promise.resolve();
        act(() => {
            pending = result.current.download(BILL);
        });
        expect(result.current.downloadingId).toBe('12:pekoInvoice');

        await act(async () => {
            finish(false);
            await pending;
        });
        expect(result.current.downloadingId).toBeNull();
    });

    it.each([
        ['the download fails', false],
        ['the file is not a PDF', { pdfBuffer: { data: [0x3c, 0x68] }, label: 'Invoice' }],
    ])('never saves a file when %s and says so', async (_case, response) => {
        (downloadBill as any).mockResolvedValue(response);
        const { result } = renderHook(() => useBillDownload());

        await act(() => result.current.download(BILL));

        expect(saveAs).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' }));
    });
});

describe('useBillsExport', () => {
    it('saves the filtered list as an Excel file named by the period', async () => {
        const blob = new Blob(['x']);
        (exportBills as any).mockResolvedValue(blob);
        const { result } = renderHook(() => useBillsExport(EXPORT_FILTERS, 3));

        await act(() => result.current.exportAs('excel'));

        expect(exportBills).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            format: 'excel',
            ...EXPORT_FILTERS,
        });
        expect(saveAs).toHaveBeenCalledWith(blob, 'Bills 2026-10-01 to 2026-11-01.xlsx');
    });

    it.each([
        ['csv', 'csv'],
        ['pdf', 'pdf'],
    ] as const)('names a %s export with the %s extension', async (format, extension) => {
        (exportBills as any).mockResolvedValue(new Blob(['x']));
        const { result } = renderHook(() => useBillsExport(EXPORT_FILTERS, 3));

        await act(() => result.current.exportAs(format));

        expect(saveAs).toHaveBeenCalledWith(
            expect.any(Blob),
            `Bills 2026-10-01 to 2026-11-01.${extension}`
        );
    });

    it('does not ask for a file when no bill matches the filters', async () => {
        const { result } = renderHook(() => useBillsExport(EXPORT_FILTERS, 0));

        await act(() => result.current.exportAs('excel'));

        expect(exportBills).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith({
            description: 'There are no bills to export for these filters.',
            variant: 'error',
        });
    });

    it('says so when the export fails', async () => {
        (exportBills as any).mockResolvedValue(false);
        const { result } = renderHook(() => useBillsExport(EXPORT_FILTERS, 3));

        await act(() => result.current.exportAs('pdf'));

        expect(saveAs).not.toHaveBeenCalled();
        expect(showToast).toHaveBeenCalledWith({
            description:
                'Could not export the bills. If there are many rows, narrow the date range and try again.',
            variant: 'error',
        });
    });
});
