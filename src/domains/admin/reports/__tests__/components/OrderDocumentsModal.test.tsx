import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { downloadOrderDocument } from '../../api/orderJournal';
import OrderDocumentsModal from '../../components/OrderJournal/OrderDocumentsModal';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => vi.fn(),
}));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('../../api/orderJournal', async importOriginal => ({
    ...(await importOriginal<typeof import('../../api/orderJournal')>()),
    downloadOrderDocument: vi.fn(),
}));

const DOCUMENTS = {
    subscriber: { invoice: false, planInvoice: false, receipt: true },
    vendor: { invoice: false, planInvoice: false },
};
const PDF = { pdfBuffer: { type: 'Buffer', data: [0x25, 0x50, 0x44, 0x46] } };

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 7 } } })
    );
});

const downloadReceipt = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Download Receipt for order 11' }));
    await waitFor(() => expect(saveAs).toHaveBeenCalledTimes(1));
};

describe('OrderDocumentsModal download source', () => {
    it('uses the Order Journal endpoint when no fetcher is given', async () => {
        (downloadOrderDocument as Mock).mockResolvedValue(PDF);
        render(
            <OrderDocumentsModal
                open
                onClose={vi.fn()}
                orderId={11}
                corporateTxnId="TXN-11"
                documents={DOCUMENTS}
            />
        );

        await downloadReceipt();

        expect(downloadOrderDocument).toHaveBeenCalledWith({
            userId: 7,
            userType: 'system_user',
            orderId: 11,
            recipient: 'subscriber',
            docType: 'receipt',
        });
    });

    it('uses the fetcher it is given instead', async () => {
        const fetchDocument = vi.fn().mockResolvedValue(PDF);
        render(
            <OrderDocumentsModal
                open
                onClose={vi.fn()}
                orderId={11}
                corporateTxnId="TXN-11"
                documents={DOCUMENTS}
                fetchDocument={fetchDocument}
            />
        );

        await downloadReceipt();

        expect(fetchDocument).toHaveBeenCalledTimes(1);
        expect(downloadOrderDocument).not.toHaveBeenCalled();
    });
});
