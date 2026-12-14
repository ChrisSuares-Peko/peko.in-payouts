import { renderHook, waitFor } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { getLatestTicket } from '../../api/index';
import { useLatestTicket } from '../../hooks/useLatestTicket';

vi.mock('../../api/index', () => ({ getLatestTicket: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(selector =>
        selector({ reducer: { auth: { role: 'corporate', id: 12 } } })
    ),
}));

describe('useLatestTicket', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('asks for the latest ticket of the module for the signed-in company', async () => {
        (getLatestTicket as Mock).mockResolvedValue({
            module: 'CTRLPay',
            lastRaisedAt: '2026-11-12T10:15:00.000Z',
        });

        const { result } = renderHook(() => useLatestTicket('CTRLPay'));

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getLatestTicket).toHaveBeenCalledWith({
            userId: 12,
            userType: 'corporate',
            module: 'CTRLPay',
        });
        expect(result.current.lastRaisedAt).toBe('2026-11-12T10:15:00.000Z');
        expect(result.current.hasFailed).toBe(false);
    });

    it('reports no date when nothing was raised for the module', async () => {
        (getLatestTicket as Mock).mockResolvedValue({ module: 'Travel', lastRaisedAt: null });

        const { result } = renderHook(() => useLatestTicket('Travel'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.lastRaisedAt).toBeNull();
        expect(result.current.hasFailed).toBe(false);
    });

    it.each([
        ['the request fails', false],
        ['the date is not a date', { module: 'CTRLPay', lastRaisedAt: 'yesterday-ish' }],
        ['the date is missing', { module: 'CTRLPay' }],
    ])('reports a failure when %s', async (_, response) => {
        (getLatestTicket as Mock).mockResolvedValue(response);

        const { result } = renderHook(() => useLatestTicket('CTRLPay'));

        await waitFor(() => expect(result.current.hasFailed).toBe(true));
        expect(result.current.isLoading).toBe(false);
        expect(result.current.lastRaisedAt).toBeNull();
    });

    it('does not ask when switched off', () => {
        const { result } = renderHook(() => useLatestTicket('CTRLPay', false));

        expect(getLatestTicket).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
    });
});
