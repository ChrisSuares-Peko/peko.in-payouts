import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import { useDownloadInvoice } from '../../../hooks/track/useDownloadInvoice';

const { dispatchMock, downloadInvoiceMock, saveAsMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    downloadInvoiceMock: vi.fn(),
    saveAsMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    downloadInvoice: downloadInvoiceMock,
}));

vi.mock('file-saver', () => ({
    saveAs: saveAsMock,
}));

describe('logisticsNew useDownloadInvoice', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('calls the API and saves the PDF blob named by tracking number', async () => {
        const response = { pdfBuffer: { data: [0x25, 0x50, 0x44, 0x46] } };
        downloadInvoiceMock.mockResolvedValue(response);
        const { result } = renderHook(() => useDownloadInvoice());

        let ret: any;
        await act(async () => {
            ret = await result.current.handleDownloadInvoice('TRK1', 250);
        });

        expect(downloadInvoiceMock).toHaveBeenCalledWith({
            userType: 'agency',
            userId: 42,
            trackingNumber: 'TRK1',
            amount: 250,
        });
        expect(saveAsMock).toHaveBeenCalledTimes(1);
        const [blob, name] = saveAsMock.mock.calls[0];
        expect(blob).toBeInstanceOf(Blob);
        expect(blob.type).toBe('application/pdf');
        expect(blob.size).toBe(4);
        expect(name).toBe('Invoice-TRK1.pdf');
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(ret).toBe(response);
        expect(result.current.isLoading).toBe(false);
    });

    it('shows an error toast and does not save on failure', async () => {
        downloadInvoiceMock.mockResolvedValue(false);
        const { result } = renderHook(() => useDownloadInvoice());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleDownloadInvoice('TRK1', 250);
        });
        expect(saveAsMock).not.toHaveBeenCalled();
        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({ description: 'Failed to download invoice.', variant: 'error' })
        );
        expect(ret).toBe(false);
        expect(result.current.isLoading).toBe(false);
    });

    it('sets isLoading while the request is pending', async () => {
        let resolve!: (v: any) => void;
        downloadInvoiceMock.mockReturnValue(new Promise(r => {
            resolve = r;
        }));
        const { result } = renderHook(() => useDownloadInvoice());
        let p: Promise<any>;
        act(() => {
            p = result.current.handleDownloadInvoice('TRK1', 1);
        });
        expect(result.current.isLoading).toBe(true);
        await act(async () => {
            resolve(false);
            await p;
        });
        expect(result.current.isLoading).toBe(false);
    });
});
