import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { downloadOrderDocument } from '../../api/orderJournal';
import { downloadTransactionDocument, getAllData } from '../../api/transactionReport';
import TransactionsReport from '../../components/Transaction/TransactionsReport';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => vi.fn(),
}));
vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false }) }));
vi.mock('@src/domains/admin/users/hooks/usePartnersForCorporate', () => ({
    default: () => ({ partnerData: [] }),
}));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('../../api/transactionReport', async importOriginal => ({
    ...(await importOriginal<typeof import('../../api/transactionReport')>()),
    getAllData: vi.fn(),
    downloadTransactionDocument: vi.fn(),
}));
vi.mock('../../api/orderJournal', async importOriginal => ({
    ...(await importOriginal<typeof import('../../api/orderJournal')>()),
    downloadOrderDocument: vi.fn(),
}));

const STATE = {
    reducer: {
        auth: { role: 'system_user', id: 7 },
        user: { user: {} },
    },
};

const NO_DOCUMENTS = {
    subscriber: { invoice: false, planInvoice: false, receipt: false },
    vendor: { invoice: false, planInvoice: false },
};

const row = (overrides: Record<string, unknown>) => ({
    transactionDate: '2025-03-14T10:00:00.000Z',
    customerName: 'Acme Corp',
    serviceCategory: 'Utility',
    service: 'Electricity',
    partner: null,
    paymentMode: 'WALLET',
    paymentInstrument: null,
    vendorName: 'BillAvenue',
    Amount: '500',
    totalAmount: '500',
    status: 'SUCCESS',
    ...overrides,
});

const RESPONSE = {
    recordsTotal: 2,
    data: [
        row({
            id: 15176,
            corporateTxnId: '1771579974764',
            documents: {
                subscriber: { invoice: true, planInvoice: false, receipt: true },
                vendor: { invoice: true, planInvoice: false },
            },
        }),
        row({ id: 15177, corporateTxnId: null, documents: NO_DOCUMENTS }),
    ],
};

const PDF_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d];

const realGetComputedStyle = window.getComputedStyle.bind(window);

beforeAll(() => {
    window.getComputedStyle = ((el: Element) =>
        realGetComputedStyle(el)) as typeof window.getComputedStyle;
    Object.defineProperty(window, 'innerWidth', { value: 1920, writable: true });
});

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(STATE));
    (getAllData as Mock).mockResolvedValue(RESPONSE);
    (downloadTransactionDocument as Mock).mockResolvedValue({
        pdfBuffer: { type: 'Buffer', data: PDF_BYTES },
    });
});

const renderPage = () =>
    render(
        <MemoryRouter>
            <TransactionsReport />
        </MemoryRouter>
    );

describe('Transaction Report documents', () => {
    it('shows how many documents each transaction has', async () => {
        renderPage();

        const withDocs = await screen.findByRole('button', {
            name: 'View documents for 1771579974764',
        });
        expect(withDocs).toBeEnabled();
        expect(within(withDocs.parentElement as HTMLElement).getByText('3')).toBeInTheDocument();

        const withoutDocs = screen.getByRole('button', { name: 'View documents for 15177' });
        expect(withoutDocs).toBeDisabled();
        expect(within(withoutDocs.parentElement as HTMLElement).getByText('0')).toBeInTheDocument();
    });

    it('keeps the documents column on screen when other columns fold on a laptop', async () => {
        window.innerWidth = 1280;
        try {
            renderPage();

            expect(
                await screen.findByRole('button', { name: 'View documents for 1771579974764' })
            ).toBeEnabled();
        } finally {
            window.innerWidth = 1920;
        }
    });

    it('lists the subscriber and vendor documents of the chosen transaction', async () => {
        renderPage();

        fireEvent.click(
            await screen.findByRole('button', { name: 'View documents for 1771579974764' })
        );

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText(/1771579974764/)).toBeInTheDocument();
        expect(within(dialog).getByText('Invoice on Platform Fee')).toBeInTheDocument();
        expect(within(dialog).getByText('Receipt')).toBeInTheDocument();
        expect(within(dialog).getByText('Invoice on Commission')).toBeInTheDocument();
        expect(within(dialog).queryByText('Copy of Invoice')).not.toBeInTheDocument();
    });

    it('downloads through the Transaction Report endpoint, not the Order Journal one', async () => {
        renderPage();

        fireEvent.click(
            await screen.findByRole('button', { name: 'View documents for 1771579974764' })
        );
        fireEvent.click(
            await screen.findByRole('button', { name: 'Download Receipt for order 15176' })
        );

        await waitFor(() => expect(saveAs).toHaveBeenCalledTimes(1));
        expect(downloadTransactionDocument).toHaveBeenCalledWith({
            userId: 7,
            userType: 'system_user',
            orderId: 15176,
            recipient: 'subscriber',
            docType: 'receipt',
        });
        expect(downloadOrderDocument).not.toHaveBeenCalled();
        expect((saveAs as unknown as Mock).mock.calls[0][1]).toBe('Receipt-15176.pdf');
    });
});
