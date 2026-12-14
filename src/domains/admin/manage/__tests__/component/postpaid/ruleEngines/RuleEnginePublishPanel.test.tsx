import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { config } from './ruleEngineFixtures';
import RuleEnginePublishPanel from '../../../../component/postpaid/ruleEngines/RuleEnginePublishPanel';
import { RuleEngineDetail } from '../../../../types/postpaid/ruleEngines';

const detail: RuleEngineDetail = {
    id: '7',
    tenantId: 'peko',
    name: 'Default',
    category: null,
    isDefault: false,
    status: 'draft',
    version: 1,
    publishedBy: 'postpaid2',
    publishedAt: '2026-11-24T00:00:00.000Z',
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
    config,
    draftConfig: config,
};

const onPublish = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    onPublish.mockResolvedValue(true);
});

describe('RuleEnginePublishPanel', () => {
    it('shows the current and next version and publishes without taking the default', () => {
        render(
            <RuleEnginePublishPanel
                detail={detail}
                pendingApprovalId={null}
                isPublishing={false}
                onPublish={onPublish}
            />
        );

        expect(screen.getByText('v1')).toBeInTheDocument();
        expect(screen.getByText('v2')).toBeInTheDocument();
        expect(screen.getByText('5 of 5 ready')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Send for approval'));

        expect(onPublish).toHaveBeenCalledWith(false);
    });

    it('publishes with the default flag when ticked', () => {
        render(
            <RuleEnginePublishPanel
                detail={detail}
                pendingApprovalId={null}
                isPublishing={false}
                onPublish={onPublish}
            />
        );

        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByText('Send for approval'));

        expect(onPublish).toHaveBeenCalledWith(true);
    });

    it('is locked while a publish is pending', () => {
        render(
            <RuleEnginePublishPanel
                detail={detail}
                pendingApprovalId="3"
                isPublishing={false}
                onPublish={onPublish}
            />
        );

        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();
    });

    it('blocks publishing until the hard checks pass', () => {
        const { rerender } = render(
            <RuleEnginePublishPanel
                detail={{ ...detail, draftConfig: null }}
                pendingApprovalId={null}
                isPublishing={false}
                onPublish={onPublish}
            />
        );
        expect(screen.getByText('Save a draft before publishing.')).toBeInTheDocument();
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();

        rerender(
            <RuleEnginePublishPanel
                detail={detail}
                pendingApprovalId={null}
                isDirty
                isPublishing={false}
                onPublish={onPublish}
            />
        );
        expect(screen.getByText('Save your unsaved edits first.')).toBeInTheDocument();
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();

        rerender(
            <RuleEnginePublishPanel
                detail={{
                    ...detail,
                    draftConfig: {
                        ...config,
                        tiers: [{ name: 'Growth', minScore: 60, baseLimit: 1 }],
                    },
                }}
                pendingApprovalId={null}
                isPublishing={false}
                onPublish={onPublish}
            />
        );
        expect(screen.getByText('Add a tier with minimum score 0.')).toBeInTheDocument();
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();
    });
});
