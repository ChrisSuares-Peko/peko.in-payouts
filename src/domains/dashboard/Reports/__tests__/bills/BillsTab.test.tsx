import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { downloadBill, exportBills, getBills } from '../../bills/api';
import BillsTab from '../../bills/components/BillsTab';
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

const INVOICE: BillEntry = {
    id: '12:fullInvoice',
    orderId: 12,
    corporateTxnId: '1787561688848',
    transactionDate: '2026-10-05T10:00:00.000Z',
    service: 'Electricity Bill',
    document: 'fullInvoice',
    kind: 'invoice',
    label: 'Invoice',
    documentNumber: 'PI-2026-0101',
    issuedDate: '2026-10-05',
    taxable: 1016.1,
    gst: 182.9,
    total: 1199,
};

const FEE_INVOICE: BillEntry = {
    ...INVOICE,
    id: '12:pekoInvoice',
    document: 'pekoInvoice',
    kind: 'platformFeeInvoice',
    label: 'Platform Fee Invoice',
    documentNumber: null,
    taxable: null,
    gst: null,
    total: 25,
};

const page = (entries: BillEntry[], recordsTotal = entries.length) => ({
    entries,
    recordsTotal,
    page: 1,
    itemsPerPage: 10,
});

const renderTab = () => render(<BillsTab initialFrom="2026-10-01" initialTo="2026-11-01" />);

beforeEach(() => {
    vi.clearAllMocks();
    (getBills as any).mockResolvedValue(page([INVOICE, FEE_INVOICE]));
});

describe('BillsTab', () => {
    it('lists each invoice of an order as its own row with the document named', async () => {
        renderTab();

        expect(await screen.findByText('Platform Fee Invoice')).toBeInTheDocument();
        expect(getBills).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            from: '2026-10-01',
            to: '2026-11-01',
            searchText: '',
            page: 1,
            itemsPerPage: 10,
        });
        expect(screen.getAllByText('1787561688848')).toHaveLength(2);
        expect(screen.getAllByText('Electricity Bill')).toHaveLength(2);
        expect(screen.getByText('PI-2026-0101')).toBeInTheDocument();
        expect(screen.getByText('₹ 1,016.10')).toBeInTheDocument();
        expect(screen.getByText('₹ 182.90')).toBeInTheDocument();
        expect(screen.getByText('₹ 1,199.00')).toBeInTheDocument();
        expect(screen.getByText('₹ 25.00')).toBeInTheDocument();
        expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
    });

    it('downloads the one invoice of the row clicked', async () => {
        (downloadBill as any).mockResolvedValue({
            pdfBuffer: { data: [0x25, 0x50, 0x44, 0x46] },
            label: 'Platform-Fee-Invoice',
        });
        renderTab();

        const button = await screen.findByLabelText(
            'Download Platform Fee Invoice for 1787561688848'
        );
        expect(button.className).toContain('!text-brandColor');
        fireEvent.click(button);

        await waitFor(() =>
            expect(saveAs).toHaveBeenCalledWith(
                expect.any(Blob),
                'Platform-Fee-Invoice-1787561688848.pdf'
            )
        );
        expect(downloadBill).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            orderId: 12,
            document: 'pekoInvoice',
        });
    });

    it('searches from the first page', async () => {
        renderTab();
        await screen.findByText('PI-2026-0101');

        fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'PI-26' } });

        await waitFor(
            () =>
                expect(getBills).toHaveBeenLastCalledWith(
                    expect.objectContaining({ searchText: 'PI-26', page: 1 })
                ),
            { timeout: 2000 }
        );
    });

    it('carries the Transactions header: title, Excel, CSV and PDF, dates and search, nothing else', async () => {
        renderTab();
        await screen.findByText('PI-2026-0101');

        expect(screen.getByText('Bills', { selector: 'h4' })).toBeInTheDocument();
        expect(screen.getByText('Excel')).toBeInTheDocument();
        expect(screen.getByText('CSV')).toBeInTheDocument();
        expect(screen.getByText('PDF')).toBeInTheDocument();
        expect(screen.queryByText(/Every invoice issued to you/)).toBeNull();
    });

    it('exports the list as a CSV file like the Transactions tab', async () => {
        (exportBills as any).mockResolvedValue(new Blob(['x']));
        renderTab();
        await screen.findByText('PI-2026-0101');

        fireEvent.click(screen.getByText('CSV'));

        await waitFor(() =>
            expect(exportBills).toHaveBeenCalledWith({
                userId: 7,
                userType: 'corporate',
                format: 'csv',
                from: '2026-10-01',
                to: '2026-11-01',
                searchText: '',
            })
        );
        expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), 'Bills 2026-10-01 to 2026-11-01.csv');
    });

    it('says so when there are no bills for the dates', async () => {
        (getBills as any).mockResolvedValue(page([]));
        renderTab();

        expect(await screen.findByText('No bills for these dates')).toBeInTheDocument();
    });

    it('pages on the right under the table, like the Transactions tab', async () => {
        (getBills as any).mockResolvedValue(page([INVOICE, FEE_INVOICE], 31));
        const { container } = renderTab();
        await screen.findByText('PI-2026-0101');

        const pagers = container.querySelectorAll('.ant-pagination');
        expect(pagers).toHaveLength(1);
        expect(pagers[0].className).toContain('text-end');
        expect(container.querySelector('.ant-table-pagination')).toBeNull();

        fireEvent.click(screen.getByTitle('2'));

        await waitFor(() =>
            expect(getBills).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
        );
    });
});
