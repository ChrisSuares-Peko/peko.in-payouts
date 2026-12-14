import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import useBusPaymentTimer from '../../hooks/useBusPaymentTimer';
import { clearBusSearchResponse } from '../../slices/busTicketSlice';

const { dispatchMock, navigateMock, mockState } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    navigateMock: vi.fn(),
    mockState: {
        reducer: { busTicket: { blockInitiatedAt: null as string | null, blockTime: 480 } },
    },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) => selector(mockState),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => navigateMock };
});

const START = new Date('2026-12-07T10:00:00.000Z');

/** Starts the block `secondsAgo` seconds before "now". */
const blockStarted = (secondsAgo: number, blockTime = 480) => {
    mockState.reducer.busTicket.blockInitiatedAt = new Date(START.getTime() - secondsAgo * 1000).toISOString();
    mockState.reducer.busTicket.blockTime = blockTime;
};

beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(START);
    mockState.reducer.busTicket.blockInitiatedAt = null;
    mockState.reducer.busTicket.blockTime = 480;
});

afterEach(() => {
    vi.useRealTimers();
});

describe('useBusPaymentTimer', () => {
    it('stays idle when disabled', () => {
        blockStarted(0);
        const { result } = renderHook(() => useBusPaymentTimer(false));

        act(() => {
            vi.advanceTimersByTime(5000);
        });

        expect(result.current.timeRemaining).toBe(0);
        expect(result.current.isExpired).toBe(false);
        expect(result.current.showExpiredModal).toBe(false);
    });

    it('counts down from the block time', () => {
        blockStarted(0, 480);
        const { result } = renderHook(() => useBusPaymentTimer(true));

        expect(result.current.timeRemaining).toBe(480);
        expect(result.current.isExpired).toBe(false);

        act(() => {
            vi.advanceTimersByTime(3000);
        });

        expect(result.current.timeRemaining).toBe(477);
    });

    it('accounts for time already elapsed since the block', () => {
        blockStarted(100, 480);
        const { result } = renderHook(() => useBusPaymentTimer(true));

        expect(result.current.timeRemaining).toBe(380);
    });

    it('warns once at the 2-minute and 1-minute marks', () => {
        blockStarted(480 - 121, 480); // 121s left
        renderHook(() => useBusPaymentTimer(true));
        expect(dispatchMock).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(1000); // 120s left
        });
        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({ description: 'Hurry! Only 2 minute(s) left to complete payment.', variant: 'warning' })
        );

        act(() => {
            vi.advanceTimersByTime(60_000); // 60s left
        });
        expect(dispatchMock).toHaveBeenCalledWith(
            showToast({ description: 'Hurry! Only 1 minute(s) left to complete payment.', variant: 'warning' })
        );
        expect(dispatchMock).toHaveBeenCalledTimes(2);
    });

    it('expires and opens the session-expired modal once time runs out', () => {
        blockStarted(478, 480); // 2s left
        const { result } = renderHook(() => useBusPaymentTimer(true));
        expect(result.current.showExpiredModal).toBe(false);

        act(() => {
            vi.advanceTimersByTime(2000);
        });

        expect(result.current.timeRemaining).toBe(0);
        expect(result.current.isExpired).toBe(true);
        expect(result.current.showExpiredModal).toBe(true);
    });

    it('is expired immediately for a block that has already lapsed', () => {
        blockStarted(1000, 480);
        const { result } = renderHook(() => useBusPaymentTimer(true));

        expect(result.current.isExpired).toBe(true);
        expect(result.current.showExpiredModal).toBe(true);
    });

    it('formats seconds as HH:MM:SS', () => {
        const { result } = renderHook(() => useBusPaymentTimer(false));

        expect(result.current.formatTime(0)).toBe('00:00:00');
        expect(result.current.formatTime(479)).toBe('00:07:59');
        expect(result.current.formatTime(3661)).toBe('01:01:01');
    });

    it('handleGoBack closes the modal, clears the booking and returns to bus search', () => {
        blockStarted(1000, 480);
        const { result } = renderHook(() => useBusPaymentTimer(true));
        expect(result.current.showExpiredModal).toBe(true);

        act(() => result.current.handleGoBack());

        expect(result.current.showExpiredModal).toBe(false);
        expect(dispatchMock).toHaveBeenCalledWith(clearBusSearchResponse());
        expect(navigateMock).toHaveBeenCalledWith(`${paths.dashboard.corporateTravel}/${paths.bus.index}`);
    });
});
