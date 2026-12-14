import { renderHook, act, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import {
    downloadInvoicePdfApi,
    getAllCreditNotesApi,
    getInvoiceById,
    getInvoicePaymentsApi,
} from '../../../api/invoices';
import { getProfileCompanyApi } from '../../../api/settings';
import useInvoiceDetails from '../../../hooks/invoiceDetails/useInvoiceDetails';

vi.mock('../../../api/invoices', () => ({
    deleteInvoicePaymentApi: vi.fn(),
    downloadCreditNotePdfApi: vi.fn(),
    downloadInvoicePdfApi: vi.fn(),
    downloadManualPaymentReceiptApi: vi.fn(),
    getAllCreditNotesApi: vi.fn(),
    getInvoiceById: vi.fn(),
    getInvoicePaymentsApi: vi.fn(),
    recordManualPaymentApi: vi.fn(),
    sendInvoiceEmailApi: vi.fn(),
    sendManualPaymentReceiptEmailApi: vi.fn(),
    updateCreditNoteStatusApi: vi.fn(),
}));

vi.mock('../../../api/settings', () => ({
    getProfileCompanyApi: vi.fn(),
}));

vi.mock('file-saver', () => ({
    saveAs: vi.fn(),
}));

const dispatchMock = vi.fn();

vi.mock('@src/hooks/hooks', () => ({
    useAppDispatch: () => dispatchMock,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(() => ({ id: 'user123', role: 'admin' })),
}));

describe('useInvoiceDetails', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        URL.createObjectURL = vi.fn(() => 'blob:preview');
        URL.revokeObjectURL = vi.fn();
        (getInvoicePaymentsApi as Mock).mockResolvedValue([]);
        (getAllCreditNotesApi as Mock).mockResolvedValue({ creditNotes: [] });
        (getProfileCompanyApi as Mock).mockResolvedValue({ name: 'Biller Co' });
    });

    it('should be a no-op when no id is provided', async () => {
        const { result } = renderHook(() => useInvoiceDetails());
        await waitFor(() => expect(result.current.isLoading).toBeFalsy());
        expect(getInvoiceById).not.toHaveBeenCalled();
    });

    it('should fetch invoice and preview on mount when id is provided', async () => {
        (getInvoiceById as Mock).mockResolvedValue({
            id: '1',
            invoiceNumber: 'INV-1',
            invoiceHtml: '<div>preview</div>',
        });
        (getInvoicePaymentsApi as Mock).mockResolvedValue([{ id: 'p1', amount: 100 }]);
        (getAllCreditNotesApi as Mock).mockResolvedValue({ creditNotes: [{ id: 'cn1' }] });

        const { result } = renderHook(() => useInvoiceDetails('1'));

        await waitFor(() => expect(result.current.isLoading).toBeFalsy());
        await waitFor(() => expect(result.current.isPreviewLoading).toBeFalsy());

        expect(result.current.invoiceData).toMatchObject({ id: '1' });
        // The preview is now the server-rendered HTML returned with the invoice
        expect(result.current.invoiceHtml).toBe('<div>preview</div>');
        expect(result.current.pdfUrl).toBeNull();
        expect(downloadInvoicePdfApi).not.toHaveBeenCalled();

        // Related data is loaded alongside the invoice
        await waitFor(() => expect(result.current.billerName).toBe('Biller Co'));
        expect(getInvoicePaymentsApi).toHaveBeenCalledWith({
            userId: 'user123',
            userType: 'admin',
            invoiceId: '1',
        });
        expect(getAllCreditNotesApi).toHaveBeenCalledWith({
            userId: 'user123',
            userType: 'admin',
            linkedInvoiceId: '1',
            includeCancelled: true,
        });
        expect(result.current.paymentHistory).toEqual([{ id: 'p1', amount: 100 }]);
        expect(result.current.creditNotes).toEqual([{ id: 'cn1' }]);
    });

    it('should show error toast when getInvoiceById fails', async () => {
        (getInvoiceById as Mock).mockResolvedValue(false);
        renderHook(() => useInvoiceDetails('1'));

        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Failed to load invoice details.', variant: 'error' })
            )
        );
    });

    it('should download pdf and call saveAs on success', async () => {
        (getInvoiceById as Mock).mockResolvedValue({ id: '1' });
        (downloadInvoicePdfApi as Mock).mockResolvedValue({
            status: true,
            data: { pdfBuffer: { data: [1, 2, 3] }, fileType: 'application/pdf' },
        });

        const { result } = renderHook(() => useInvoiceDetails('1'));
        await waitFor(() => expect(result.current.isLoading).toBeFalsy());

        await act(async () => {
            await result.current.downloadPdf('1');
        });

        expect(saveAs).toHaveBeenCalled();
    });

    it('should show error toast when download API returns failure', async () => {
        (getInvoiceById as Mock).mockResolvedValue({ id: '1' });
        // No PDF is fetched on mount anymore, so the first call is the explicit download
        (downloadInvoicePdfApi as Mock).mockResolvedValueOnce({
            status: false,
            message: 'download failed',
        });

        const { result } = renderHook(() => useInvoiceDetails('1'));
        await waitFor(() => expect(result.current.isLoading).toBeFalsy());

        await act(async () => {
            await result.current.downloadPdf('1');
        });

        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({ description: 'download failed', variant: 'error' })
        );
    });
});
