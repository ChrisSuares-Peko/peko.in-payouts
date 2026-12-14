import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import { useDownloadLabel } from '../../../hooks/track/useDownloadLabel';

const { dispatchMock, downloadLabelApiMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    downloadLabelApiMock: vi.fn(),
    state: { reducer: { auth: { role: 'agency', id: 42 } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    downloadLabelApi: downloadLabelApiMock,
}));

describe('useDownloadLabel', () => {
    let openSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        vi.clearAllMocks();
        openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    });

    afterEach(() => {
        openSpy.mockRestore();
    });

    it('opens the label URL in a new tab', async () => {
        downloadLabelApiMock.mockResolvedValue({ labelUrl: 'https://label.pdf' });
        const { result } = renderHook(() => useDownloadLabel());
        let ret: any;
        await act(async () => {
            ret = await result.current.handleDownloadLabel('TRK1');
        });
        expect(downloadLabelApiMock).toHaveBeenCalledWith({
            userType: 'agency',
            userId: 42,
            trackingNumber: 'TRK1',
        });
        expect(openSpy).toHaveBeenCalledWith('https://label.pdf', '_blank');
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(ret).toEqual({ labelUrl: 'https://label.pdf' });
        expect(result.current.isLoading).toBe(false);
    });

    it.each([[false], [{ labelUrl: '' }], [{}]])(
        'shows an error toast when response is %j',
        async response => {
            downloadLabelApiMock.mockResolvedValue(response);
            const { result } = renderHook(() => useDownloadLabel());
            await act(async () => {
                await result.current.handleDownloadLabel('TRK1');
            });
            expect(openSpy).not.toHaveBeenCalled();
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Failed to download label.', variant: 'error' })
            );
            expect(result.current.isLoading).toBe(false);
        }
    );
});
