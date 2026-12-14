import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import FormPublishPanel from '../../../../component/postpaid/forms/FormPublishPanel';
import { OnboardingFormDetail } from '../../../../types/postpaid/forms';

const detail: OnboardingFormDetail = {
    id: '6',
    tenantId: 'peko',
    name: 'Peko Postpaid application',
    version: 2,
    status: 'draft',
    publishedBy: null,
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
        },
    ],
    requiredDocuments: [],
    layout: {
        sections: [{ key: 'company', step: 'business', title: 'Company' }],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

const onPublish = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    onPublish.mockResolvedValue(true);
});

describe('FormPublishPanel', () => {
    it('sums up the draft and publishes the saved version', () => {
        render(
            <FormPublishPanel
                detail={detail}
                pendingApprovalId={null}
                isDirty={false}
                isPublishing={false}
                onPublish={onPublish}
            />
        );

        expect(screen.getByText('v2')).toBeInTheDocument();
        expect(screen.getByText('1 field · 0 documents · 1 section')).toBeInTheDocument();
        expect(screen.getByText('Ready to publish?')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Send for approval'));

        expect(onPublish).toHaveBeenCalledTimes(1);
    });

    it('asks to save first while there are unsaved edits', () => {
        render(
            <FormPublishPanel
                detail={detail}
                pendingApprovalId={null}
                isDirty
                isPublishing={false}
                onPublish={onPublish}
            />
        );

        expect(screen.getByText(/Save the draft first/)).toBeInTheDocument();
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();
    });

    it('is locked while a publish is pending or once the version is active', () => {
        const { rerender } = render(
            <FormPublishPanel
                detail={detail}
                pendingApprovalId="3"
                isDirty={false}
                isPublishing={false}
                onPublish={onPublish}
            />
        );
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();

        rerender(
            <FormPublishPanel
                detail={{ ...detail, status: 'active' }}
                pendingApprovalId={null}
                isDirty={false}
                isPublishing={false}
                onPublish={onPublish}
            />
        );
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();
    });
});
