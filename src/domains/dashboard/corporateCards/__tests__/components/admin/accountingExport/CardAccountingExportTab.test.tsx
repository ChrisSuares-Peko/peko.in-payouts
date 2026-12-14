import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAccountingExportOverview } from '../../../../../Reports/accountingExport/hooks/useAccountingExportOverview';
import { useProviderActions } from '../../../../../Reports/accountingExport/hooks/useProviderActions';
import { CardOverviewResponse } from '../../../../../Reports/accountingExport/types';
import CardAccountingExportTab from '../../../../components/admin/accountingExport/CardAccountingExportTab';
import { CARD_CONNECT_COPY, CARD_LOCKED_COPY } from '../../../../utils/accountingExportCopy';

vi.mock('../../../../../Reports/accountingExport/hooks/useAccountingExportOverview', () => ({
    useAccountingExportOverview: vi.fn(),
}));
vi.mock('../../../../../Reports/accountingExport/hooks/useProviderActions', () => ({
    useProviderActions: vi.fn(() => ({
        actionLoading: false,
        switching: null,
        connect: vi.fn(),
        fetchOrganizations: vi.fn().mockResolvedValue([]),
        selectOrganization: vi.fn(),
        disconnect: vi.fn(),
        activate: vi.fn(),
    })),
}));
vi.mock('../../../../../Reports/accountingExport/hooks/useOAuthReturn', () => ({
    useOAuthReturn: vi.fn(),
}));
vi.mock('../../../../../Reports/accountingExport/components/locked/LockedState', () => ({
    default: ({ copy }: any) => <div>{`locked:${copy.title}`}</div>,
}));
vi.mock('../../../../../Reports/accountingExport/components/connect/ConnectState', () => ({
    default: ({ scope, copy, onDisconnect }: any) => (
        <div>
            <div>{`connect:${scope}:${copy.subtitle}`}</div>
            {onDisconnect && (
                <button type="button" onClick={() => onDisconnect('zoho-books')}>
                    disconnect-zoho
                </button>
            )}
        </div>
    ),
}));
vi.mock('../../../../components/admin/accountingExport/CardWorkspace', () => ({
    default: () => <div>card-workspace</div>,
}));
vi.mock('../../../../../Reports/accountingExport/components/connect/OrgSelectModal', () => ({
    default: () => null,
}));

const provider = {
    slug: 'zoho-books' as const,
    name: 'Zoho Books',
    availability: 'AVAILABLE' as const,
    integration: null,
};

const overview = (patch: Partial<CardOverviewResponse> = {}): CardOverviewResponse => ({
    access: { included: true, limit: null, used: 0, remaining: null },
    plan: { name: 'Peko+', renewsOn: null },
    active: null,
    providers: [provider],
    states: [],
    cardAccount: null,
    cardAccountSuggestedName: 'Peko Corporate Card',
    ...patch,
});

const mockOverview = (value: Record<string, unknown>) =>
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

describe('CardAccountingExportTab', () => {
    it('reads the card overview and scopes the provider actions to the cards tab', () => {
        mockOverview({ isLoading: true });
        const { container } = render(<CardAccountingExportTab />);

        expect(container.querySelector('.ant-skeleton')).not.toBeNull();
        expect(useAccountingExportOverview).toHaveBeenCalledWith('corporate-cards');
        expect(useProviderActions).toHaveBeenCalledWith(
            expect.objectContaining({ scope: 'corporate-cards' })
        );
    });

    it('offers a retry when the overview cannot be loaded', () => {
        const refetch = vi.fn();
        mockOverview({ failed: true, refetch });
        render(<CardAccountingExportTab />);

        expect(screen.getByText(/unavailable right now/i)).toBeInTheDocument();
        screen.getByText('Try again').closest('button')!.click();
        expect(refetch).toHaveBeenCalled();
    });

    it('shows the card-specific locked page when the plan excludes the service', () => {
        mockOverview({
            overview: overview({
                access: { included: false, limit: null, used: 0, remaining: null },
            }),
        });
        render(<CardAccountingExportTab />);

        expect(screen.getByText(`locked:${CARD_LOCKED_COPY.title}`)).toBeInTheDocument();
    });

    it('lets a half-finished connection be disconnected from the connect state', async () => {
        const disconnect = vi.fn().mockResolvedValue(true);
        (useProviderActions as any).mockReturnValue({
            actionLoading: false,
            switching: null,
            connect: vi.fn(),
            fetchOrganizations: vi.fn().mockResolvedValue([]),
            selectOrganization: vi.fn(),
            disconnect,
            activate: vi.fn(),
        });
        mockOverview({ overview: overview() });
        render(<CardAccountingExportTab />);

        screen.getByText('disconnect-zoho').closest('button')!.click();

        expect(disconnect).toHaveBeenCalledWith('zoho-books');
    });

    it('shows the connect state with card copy, and the card workspace once a provider is active', () => {
        mockOverview({ overview: overview() });
        const { unmount } = render(<CardAccountingExportTab />);
        expect(
            screen.getByText(`connect:corporate-cards:${CARD_CONNECT_COPY.subtitle}`)
        ).toBeInTheDocument();
        unmount();

        mockOverview({
            overview: overview({ active: 'zoho-books' }),
            activeProvider: { ...provider, integration: { id: '1', status: 'CONNECTED' } },
        });
        render(<CardAccountingExportTab />);
        expect(screen.getByText('card-workspace')).toBeInTheDocument();
    });
});
