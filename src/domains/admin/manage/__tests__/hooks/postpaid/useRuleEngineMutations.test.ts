import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    createRuleEngine,
    getRuleEngineTemplate,
    publishRuleEngine,
    saveRuleEngineDraft,
    testRuleEngine,
} from '../../../api/postpaid/ruleEngines';
import useRuleEngineMutations from '../../../hooks/postpaid/useRuleEngineMutations';
import { RuleEngineConfig } from '../../../types/postpaid/ruleEngines';
import { toRuleEngineFormValues } from '../../../utils/postpaid/ruleEngineForm';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../../api/postpaid/ruleEngines', () => ({
    getRuleEngines: vi.fn(),
    getRuleEngineTemplate: vi.fn(),
    getLinkableFields: vi.fn(),
    createRuleEngine: vi.fn(),
    getRuleEngine: vi.fn(),
    saveRuleEngineDraft: vi.fn(),
    publishRuleEngine: vi.fn(),
    testRuleEngine: vi.fn(),
}));

const mockDispatch = vi.fn();

const config: RuleEngineConfig = {
    scorecard: [
        {
            key: 'employees',
            label: 'Employees',
            fieldKey: 'employees',
            fieldLabel: 'Number of employees',
            fieldType: 'select',
            active: true,
            levels: [{ op: 'equals', value: '1-10', points: 2 }],
        },
    ],
    tiers: [{ name: 'Starter', minScore: 0, baseLimit: 5000 }],
    rules: [],
    guardrails: {
        minLimit: 5000,
        maxLimit: 500000,
        maxPctOfMonthlyVolume: 150,
        volumeFieldKey: null,
    },
};

const answers = { employees: '1-10', expectedMonthlySpend: '30000' };

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (getRuleEngineTemplate as unknown as Mock).mockResolvedValue(config);
    (createRuleEngine as unknown as Mock).mockResolvedValue({ id: '7', name: 'Default' });
    (saveRuleEngineDraft as unknown as Mock).mockResolvedValue({
        ruleEngineId: '7',
        draftConfig: config,
    });
    (publishRuleEngine as unknown as Mock).mockResolvedValue({
        approvalId: '3',
        status: 'pending',
    });
    (testRuleEngine as unknown as Mock).mockResolvedValue({
        source: 'draft',
        result: { score: 100, tier: 'Starter', limit: 5000, decision: 'autoApproved', steps: [] },
    });
});

describe('useRuleEngineMutations', () => {
    it('creates from the template and toasts', async () => {
        const { result } = renderHook(() => useRuleEngineMutations());

        let created: unknown;
        await act(async () => {
            created = await result.current.create('Default', '', true);
        });

        expect(getRuleEngineTemplate).toHaveBeenCalledWith('system_user', 9);
        expect(createRuleEngine).toHaveBeenCalledWith('system_user', 9, {
            name: 'Default',
            category: null,
            draftConfig: config,
        });
        expect(created).toEqual({ id: '7', name: 'Default' });
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'success' }) })
        );
    });

    it('creates blank with a category without fetching the template', async () => {
        const { result } = renderHook(() => useRuleEngineMutations());

        await act(async () => {
            await result.current.create('Travel', 'travel', false);
        });

        expect(getRuleEngineTemplate).not.toHaveBeenCalled();
        expect(createRuleEngine).toHaveBeenCalledWith('system_user', 9, {
            name: 'Travel',
            category: 'travel',
        });
    });

    it('saves the draft as a config built from the form', async () => {
        const { result } = renderHook(() => useRuleEngineMutations());

        let saved: boolean | undefined;
        await act(async () => {
            saved = await result.current.saveDraft('7', toRuleEngineFormValues(config));
        });

        expect(saved).toBe(true);
        expect(saveRuleEngineDraft).toHaveBeenCalledWith('system_user', 9, '7', config);
    });

    it('publishes with the default flag and reports the approval', async () => {
        const { result } = renderHook(() => useRuleEngineMutations());

        await act(async () => {
            await result.current.publish('7', true);
        });

        expect(publishRuleEngine).toHaveBeenCalledWith('system_user', 9, '7', true);
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({ description: expect.stringContaining('#3') }),
            })
        );
    });

    it('runs a test with the answers and returns the result', async () => {
        const { result } = renderHook(() => useRuleEngineMutations());

        let outcome: unknown;
        await act(async () => {
            outcome = await result.current.runTest('7', answers, 'draft');
        });

        expect(testRuleEngine).toHaveBeenCalledWith('system_user', 9, '7', answers, 'draft');
        expect(outcome).toMatchObject({ score: 100, decision: 'autoApproved' });
    });

    it('stays quiet and returns false when a call is refused', async () => {
        (saveRuleEngineDraft as unknown as Mock).mockResolvedValue(false);
        (testRuleEngine as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useRuleEngineMutations());

        let saved: boolean | undefined;
        let tested: unknown;
        await act(async () => {
            saved = await result.current.saveDraft('7', toRuleEngineFormValues(config));
            tested = await result.current.runTest('7', answers, 'draft');
        });

        expect(saved).toBe(false);
        expect(tested).toBe(false);
        expect(mockDispatch).not.toHaveBeenCalled();
    });
});
