import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import FormPayloadView from '../../../../component/postpaid/approvals/payloadViews/FormPayloadView';
import { useActiveFormDefinition } from '../../../../hooks/postpaid/useApprovalSources';
import { PostpaidApprovalRow } from '../../../../types/postpaid/approvals';

vi.mock('../../../../hooks/postpaid/useApprovalSources', () => ({
    useActiveFormDefinition: vi.fn(),
    useActiveEngineConfig: vi.fn(),
}));

const payload = {
    tenantId: 'peko',
    formId: 6,
    name: 'Peko Postpaid application',
    version: 2,
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
        },
        { key: 'gstin', section: 'company', type: 'text', label: 'GSTIN', required: true },
    ],
    requiredDocuments: [
        { documentType: 'pan', step: 'documents', label: 'Company PAN', required: true },
    ],
    layout: {
        sections: [
            { key: 'company', step: 'business', title: 'Company' },
            { key: 'consents', step: 'signatory', title: 'Consents' },
        ],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

const row = (over: Partial<PostpaidApprovalRow> = {}): PostpaidApprovalRow => ({
    id: '4',
    type: 'onboardingForm',
    referenceId: '6',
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
    (useActiveFormDefinition as unknown as Mock).mockReturnValue({
        definition: {
            fields: [payload.fields[0]],
            requiredDocuments: payload.requiredDocuments,
            layout: { ...payload.layout, sections: [payload.layout.sections[0]] },
        },
        version: 1,
        isLoading: false,
    });
});

describe('FormPayloadView', () => {
    it('sums up the form and lists the changes from the live version', () => {
        render(<FormPayloadView row={row()} />);

        expect(screen.getByText('Peko Postpaid application')).toBeInTheDocument();
        expect(screen.getByText('v2 (replaces v1)')).toBeInTheDocument();
        expect(screen.getByText('2 fields · 1 document · 2 sections')).toBeInTheDocument();
        expect(screen.getByText('2 changes from the live version')).toBeInTheDocument();
        expect(screen.getByText('Questions: 1 added (GSTIN)')).toBeInTheDocument();
        expect(screen.getByText('Sections: 1 added (Consents)')).toBeInTheDocument();
        expect(useActiveFormDefinition).toHaveBeenCalledWith(true);
    });

    it('does not compare a decided change and copes without a definition', () => {
        render(
            <FormPayloadView
                row={row({ status: 'approved', payload: { name: 'Old', version: 1 } })}
            />
        );

        expect(screen.getByText('Old')).toBeInTheDocument();
        expect(screen.getByText('v1')).toBeInTheDocument();
        expect(screen.queryByText(/from the live version/)).not.toBeInTheDocument();
        expect(useActiveFormDefinition).toHaveBeenCalledWith(false);
    });
});
