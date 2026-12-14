import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AccountingExportTab from '../../../accountingExport/components/AccountingExportTab';
import { useAccountingExportOverview } from '../../../accountingExport/hooks/useAccountingExportOverview';
import { OverviewResponse } from '../../../accountingExport/types';

vi.mock('../../../accountingExport/hooks/useAccountingExportOverview', () => ({
    useAccountingExportOverview: vi.fn(),
}));
vi.mock('../../../accountingExport/hooks/useProviderActions', () => ({
    useProviderActions: () => ({
        actionLoading: false,
        switching: null,
        connect: vi.fn(),
        fetchOrganizations: vi.fn().mockResolvedValue([]),
        selectOrganization: vi.fn(),
        disconnect: vi.fn(),
        activate: vi.fn(),
    }),
}));
vi.mock('../../../accountingExport/hooks/useOAuthReturn', () => ({ useOAuthReturn: vi.fn() }));
vi.mock('../../../accountingExport/components/locked/LockedState', () => ({
    default: () => <div>locked-state</div>,
}));
vi.mock('../../../accountingExport/components/connect/ConnectState', () => ({
    default: () => <div>connect-state</div>,
}));
vi.mock('../../../accountingExport/components/workspace/Workspace', () => ({
    default: () => <div>workspace</div>,
}));
vi.mock('../../../accountingExport/components/connect/OrgSelectModal', () => ({
    default: () => null,
}));

const overview = (patch: Partial<OverviewResponse> = {}): OverviewResponse => ({
    access: { included: true, limit: null, used: 0, remaining: null },
    plan: { name: 'Peko+', renewsOn: null },
    active: null,
    providers: [
        { slug: 'zoho-books', name: 'Zoho Books', availability: 'AVAILABLE', integration: null },
    ],
    states: [],
    ...patch,
});

const mockOverview = (value: Partial<ReturnType<typeof useAccountingExportOverview>>) =>
    (useAccountingExportOverview as any).mockReturnValue({
        payload: { userId: 1, userType: 'corporate' },
        overview: null,
        isLoading: false,
        failed: false,
        refetch: vi.fn(),
        activeProvider: null,
        rateLimited: false,
        ...value,
    });

beforeEach(() => vi.clearAllMocks());

describe('AccountingExportTab', () => {
    it('shows a skeleton while the overview loads', () => {
        mockOverview({ isLoading: true });
        const { container } = render(<AccountingExportTab />);
        expect(container.querySelector('.ant-skeleton')).not.toBeNull();
    });

    it('shows the locked page when the plan does not include the service', () => {
        mockOverview({
            overview: overview({
                access: { included: false, limit: null, used: 0, remaining: null },
            }),
        });
        render(<AccountingExportTab />);
        expect(screen.getByText('locked-state')).toBeInTheDocument();
    });

    it('shows the connect page when nothing is active and the workspace when a provider is', () => {
        mockOverview({ overview: overview() });
        const { rerender } = render(<AccountingExportTab />);
        expect(screen.getByText('connect-state')).toBeInTheDocument();

        const active = overview({
            active: 'zoho-books',
            providers: [
                {
                    slug: 'zoho-books',
                    name: 'Zoho Books',
                    availability: 'AVAILABLE',
                    integration: {
                        id: 'int-1',
                        status: 'CONNECTED',
                        organizationId: 'o',
                        organizationName: 'Naav',
                        currencyCode: 'INR',
                        isActive: true,
                        chartSyncedAt: null,
                        lastErrorCode: null,
                        lastError: null,
                        lastErrorAt: null,
                        connectedAt: null,
                    },
                },
            ],
        });
        mockOverview({ overview: active, activeProvider: active.providers[0] });
        rerender(<AccountingExportTab />);
        expect(screen.getByText('workspace')).toBeInTheDocument();
    });

    it('offers a retry when the overview cannot be loaded', () => {
        const refetch = vi.fn();
        mockOverview({ failed: true, refetch });
        render(<AccountingExportTab />);
        screen.getByRole('button', { name: 'Try again' }).click();
        expect(refetch).toHaveBeenCalled();
    });
});
