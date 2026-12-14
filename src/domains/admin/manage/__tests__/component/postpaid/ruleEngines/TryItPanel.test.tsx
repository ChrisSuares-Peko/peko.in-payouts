import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { detail, fields } from './ruleEngineFixtures';
import TryItPanel, { RUN_FAILED } from '../../../../component/postpaid/ruleEngines/TryItPanel';
import { RuleEngineTestResult } from '../../../../types/postpaid/ruleEngines';

const result: RuleEngineTestResult = {
    score: 100,
    tier: 'Starter',
    limit: 5000,
    decision: 'autoApproved',
    steps: [
        {
            kind: 'score',
            key: 'entity',
            label: 'Legal entity',
            fieldKey: 'legalEntityType',
            value: 'privateLimited',
            level: 'equals privateLimited',
            levelPoints: 10,
            maxPoints: 10,
            itemMax: 100,
            points: 100,
        },
        { kind: 'tier', tier: 'Starter', limit: 5000 },
        {
            kind: 'rule',
            key: 'x',
            label: 'Unaudited review',
            effect: 'review',
            limit: 5000,
            review: true,
        },
        { kind: 'guardrail', guardrail: 'minLimit', limit: 5000 },
    ],
};

const onRun = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    onRun.mockResolvedValue(result);
});

describe('TryItPanel', () => {
    it('renders one input per linked field, runs the draft and shows the result in plain words', async () => {
        render(
            <TryItPanel
                detail={detail}
                fields={fields}
                hasUnsavedChanges={false}
                isTesting={false}
                onRun={onRun}
            />
        );

        expect(screen.getByText('Legal entity type')).toBeInTheDocument();
        expect(screen.getByText('Date of incorporation')).toBeInTheDocument();
        expect(screen.getByText('Expected monthly spend')).toBeInTheDocument();
        expect(screen.queryByText('Annual net profit')).not.toBeInTheDocument();
        expect(screen.getByText('Live').closest('.ant-segmented-item')).toHaveClass(
            'ant-segmented-item-disabled'
        );

        fireEvent.mouseDown(screen.getByText('Select'));
        fireEvent.click(await screen.findByText('Private Limited Company'));
        fireEvent.change(screen.getByPlaceholderText('0'), { target: { value: '30000' } });
        fireEvent.click(screen.getByText('Run test'));

        await waitFor(() =>
            expect(onRun).toHaveBeenCalledWith(
                { legalEntityType: 'privateLimited', expectedMonthlySpend: '30000' },
                'draft'
            )
        );
        expect(await screen.findByText('Score 100 of 100')).toBeInTheDocument();
        expect(screen.getByText('Within your limit')).toBeInTheDocument();
        expect(screen.getByText('Starter · ₹ 5,000.00')).toBeInTheDocument();
        expect(screen.getByText('Unaudited review (second approval)')).toBeInTheDocument();
        expect(screen.getByText('Minimum limit → ₹ 5,000.00')).toBeInTheDocument();
        expect(screen.getByText('Within ops limit')).toBeInTheDocument();
        expect(screen.getAllByText('₹ 5,000.00').length).toBeGreaterThan(0);
    });

    it('shows an error instead of clearing silently when the run fails', async () => {
        onRun.mockResolvedValue(false);
        render(
            <TryItPanel
                detail={detail}
                fields={fields}
                hasUnsavedChanges={false}
                isTesting={false}
                onRun={onRun}
            />
        );

        fireEvent.click(screen.getByText('Run test'));

        expect(await screen.findByText(RUN_FAILED)).toBeInTheDocument();
    });

    it('reminds the admin to save unsaved changes and offers the live version', () => {
        render(
            <TryItPanel
                detail={{ ...detail, version: 2, config: detail.draftConfig }}
                fields={fields}
                hasUnsavedChanges
                isTesting={false}
                onRun={onRun}
            />
        );

        expect(
            screen.getByText('Save the draft first: the test runs the last saved draft.')
        ).toBeInTheDocument();
        expect(screen.getByText('Live v2')).toBeInTheDocument();
    });

    it('explains when nothing is linked yet', () => {
        render(
            <TryItPanel
                detail={{ ...detail, draftConfig: null }}
                fields={fields}
                hasUnsavedChanges={false}
                isTesting={false}
                onRun={onRun}
            />
        );

        expect(screen.getByText(/Link scorecard items or rules/)).toBeInTheDocument();
    });
});
