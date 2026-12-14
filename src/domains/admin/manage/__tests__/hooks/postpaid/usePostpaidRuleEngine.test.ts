import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getRuleEngine, getRuleEngines } from '../../../api/postpaid/ruleEngines';
import usePostpaidRuleEngine from '../../../hooks/postpaid/usePostpaidRuleEngine';
import usePostpaidRuleEngines from '../../../hooks/postpaid/usePostpaidRuleEngines';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../api/postpaid/ruleEngines', () => ({
    getRuleEngines: vi.fn(),
    getRuleEngine: vi.fn(),
}));

const row = {
    id: '7',
    tenantId: 'peko',
    name: 'Default',
    category: null,
    isDefault: false,
    status: 'draft',
    version: 0,
    publishedBy: null,
    publishedAt: null,
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (getRuleEngines as unknown as Mock).mockResolvedValue({ data: [row], recordsTotal: 1 });
    (getRuleEngine as unknown as Mock).mockResolvedValue({
        ruleEngine: { ...row, config: null, draftConfig: { tiers: [] } },
        pendingApprovalId: '3',
    });
});

describe('usePostpaidRuleEngines', () => {
    it('lists with the filters for the session admin', async () => {
        const { result } = renderHook(() =>
            usePostpaidRuleEngines({ status: 'draft', page: 1, itemsPerPage: 10 })
        );

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getRuleEngines).toHaveBeenCalledWith({
            userId: 9,
            userType: 'system_user',
            status: 'draft',
            page: 1,
            itemsPerPage: 10,
        });
        expect(result.current.tableData).toEqual([row]);
        expect(result.current.count).toBe(1);
    });
});

describe('usePostpaidRuleEngine', () => {
    it('loads nothing without an id', () => {
        const { result } = renderHook(() => usePostpaidRuleEngine(null));

        expect(getRuleEngine).not.toHaveBeenCalled();
        expect(result.current.detail).toBeNull();
    });

    it('loads the detail and the pending publish for an id', async () => {
        const { result } = renderHook(() => usePostpaidRuleEngine('7'));

        await waitFor(() => expect(result.current.detail).not.toBeNull());

        expect(getRuleEngine).toHaveBeenCalledWith('system_user', 9, '7');
        expect(result.current.detail?.draftConfig).toEqual({ tiers: [] });
        expect(result.current.pendingApprovalId).toBe('3');
        expect(result.current.loadFailed).toBe(false);
    });

    it('flags a failed load', async () => {
        (getRuleEngine as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => usePostpaidRuleEngine('7'));

        await waitFor(() => expect(result.current.loadFailed).toBe(true));

        expect(result.current.detail).toBeNull();
    });
});
