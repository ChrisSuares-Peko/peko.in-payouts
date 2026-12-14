import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { searchHsnCode } from '../../../../../api';
import GstInformation from '../../../../../components/steps/proprietorship/gst/GstInformation';
import { renderWithFormik } from '../../formikHarness';

const { dispatchMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../../../api', () => ({ searchHsnCode: vi.fn() }));

const searchMock = vi.mocked(searchHsnCode);

const hsnInput = () => document.getElementById('gst.hsnSac') as HTMLInputElement;
const search = (value: string) => fireEvent.change(hsnInput(), { target: { value } });

const flush = async (ms: number) => {
    await act(async () => {
        vi.advanceTimersByTime(ms);
    });
    await act(async () => {
        await Promise.resolve();
    });
};

describe('GstInformation — HSN/SAC search', () => {
    beforeEach(() => {
        searchMock.mockReset();
        dispatchMock.mockClear();
        vi.useFakeTimers();
    });
    afterEach(() => vi.useRealTimers());

    it('waits 400 ms, then searches by the trimmed code', async () => {
        searchMock.mockResolvedValue({ data: [] });
        renderWithFormik(<GstInformation />, { gst: { businessActivity: [], hsnSac: [] } });
        fireEvent.mouseDown(hsnInput());
        search(' 23 ');
        await flush(399);
        expect(searchMock).not.toHaveBeenCalled();
        await flush(1);
        expect(searchMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', hsncode: '23' });
    });

    it('does not search for fewer than 2 characters', async () => {
        renderWithFormik(<GstInformation />, { gst: { businessActivity: [], hsnSac: [] } });
        fireEvent.mouseDown(hsnInput());
        search('2');
        await flush(1000);
        expect(searchMock).not.toHaveBeenCalled();
    });

    it('debounces rapid typing into a single search for the latest query', async () => {
        searchMock.mockResolvedValue({ data: [] });
        renderWithFormik(<GstInformation />, { gst: { businessActivity: [], hsnSac: [] } });
        fireEvent.mouseDown(hsnInput());
        search('23');
        await flush(200);
        search('230');
        await flush(200);
        search('2309');
        await flush(400);
        expect(searchMock).toHaveBeenCalledTimes(1);
        expect(searchMock).toHaveBeenCalledWith(expect.objectContaining({ hsncode: '2309' }));
    });

    it('cancels a pending search when the query drops below 2 characters', async () => {
        renderWithFormik(<GstInformation />, { gst: { businessActivity: [], hsnSac: [] } });
        fireEvent.mouseDown(hsnInput());
        search('23');
        await flush(100);
        search('2');
        await flush(1000);
        expect(searchMock).not.toHaveBeenCalled();
    });

    it('toasts an error when the search fails', async () => {
        searchMock.mockResolvedValue(false);
        renderWithFormik(<GstInformation />, { gst: { businessActivity: [], hsnSac: [] } });
        fireEvent.mouseDown(hsnInput());
        search('23');
        await flush(400);
        expect(dispatchMock).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    variant: 'error',
                    description: 'Could not search HSN/SAC codes',
                }),
            })
        );
    });

    it('stores HSN codes as goods and chapter-99 codes as SAC services', async () => {
        searchMock.mockResolvedValue({
            data: [
                { code: '2309', description: 'Animal feed' },
                { hsn_code: '998314', hsn_description: 'IT design services' },
                { code: '', description: 'dropped' },
            ],
        });
        const { values } = renderWithFormik(<GstInformation />, {
            gst: { businessActivity: [], hsnSac: [] },
        });
        fireEvent.mouseDown(hsnInput());
        search('23');
        await flush(400);
        vi.useRealTimers();

        await waitFor(() => expect(screen.getByText('2309 — Animal feed')).toBeInTheDocument());
        expect(screen.queryByText(/dropped/)).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('2309 — Animal feed'));
        fireEvent.click(screen.getByText('998314 — IT design services'));
        await waitFor(() =>
            expect(values().gst.hsnSac).toEqual([
                'HSN - 2309 - Animal feed',
                'SAC - 998314 - IT design services',
            ])
        );
    });
});

describe('GstInformation — business activity', () => {
    it('asks to specify the activity only when "Others" is selected', () => {
        const { unmount } = renderWithFormik(<GstInformation />, {
            gst: { businessActivity: ['Import'], hsnSac: [] },
        });
        expect(screen.queryByText('Others (specify)')).not.toBeInTheDocument();
        unmount();
        renderWithFormik(<GstInformation />, { gst: { businessActivity: ['Import', 'Others'], hsnSac: [] } });
        expect(screen.getByText('Others (specify)')).toBeInTheDocument();
    });
});
