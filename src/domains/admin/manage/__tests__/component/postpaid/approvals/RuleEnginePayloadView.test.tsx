import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import RuleEnginePayloadView from '../../../../component/postpaid/approvals/payloadViews/RuleEnginePayloadView';
import { useActiveEngineConfig } from '../../../../hooks/postpaid/useApprovalSources';
import { PostpaidApprovalRow } from '../../../../types/postpaid/approvals';
import { config } from '../ruleEngines/ruleEngineFixtures';

vi.mock('../../../../hooks/postpaid/useApprovalSources', () => ({
    useActiveFormDefinition: vi.fn(),
    useActiveEngineConfig: vi.fn(),
}));

const payload = {
    tenantId: 'peko',
    ruleEngineId: 7,
    name: 'Default engine',
    version: 2,
    makeDefault: true,
    config: {
        ...config,
        scorecard: [
            ...config.scorecard,
            {
                ...config.scorecard[0],
                key: 'off',
                label: 'Switched off',
                fieldKey: 'other',
                active: false,
            },
        ],
        eligibleServices: undefined,
    },
};

const row = (over: Partial<PostpaidApprovalRow> = {}): PostpaidApprovalRow => ({
    id: '4',
    type: 'ruleEngine',
    referenceId: '7',
    payload,
    amount: null,
    level: 1,
    status: 'pending',
    requestedBy: 'postpaid',
    approvedBy: null,
    comments: null,
    decidedAt: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    ...over,
});

beforeEach(() => {
    vi.clearAllMocks();
    (useActiveEngineConfig as unknown as Mock).mockReturnValue({
        config,
        version: 1,
        isLoading: false,
    });
});

describe('RuleEnginePayloadView', () => {
    it('sums up the version and lists the changes from the live engine', () => {
        render(<RuleEnginePayloadView row={row()} />);

        expect(screen.getByText('Default engine')).toBeInTheDocument();
        expect(screen.getByText('v2 (replaces v1)')).toBeInTheDocument();
        expect(screen.getByText('Yes')).toBeInTheDocument();
        expect(screen.getByText('2 changes from the live version')).toBeInTheDocument();
        expect(screen.getByText('Scorecard: 1 added (Switched off)')).toBeInTheDocument();
        expect(
            screen.getByText('Eligible services: now inherited from settings')
        ).toBeInTheDocument();
        expect(useActiveEngineConfig).toHaveBeenCalledWith('7');
    });

    it('shows a first version without a live engine and skips the comparison once decided', () => {
        (useActiveEngineConfig as unknown as Mock).mockReturnValue({
            config: null,
            version: 0,
            isLoading: false,
        });
        const { rerender } = render(
            <RuleEnginePayloadView row={row({ payload: { ...payload, version: 1 } })} />
        );

        expect(screen.getByText('v1')).toBeInTheDocument();
        expect(screen.getByText('First published version.')).toBeInTheDocument();

        rerender(<RuleEnginePayloadView row={row({ status: 'rejected' })} />);
        expect(screen.queryByText(/from the live version/)).not.toBeInTheDocument();
        expect(useActiveEngineConfig).toHaveBeenLastCalledWith(null);
    });
});
