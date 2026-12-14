import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    getTransactions,
    setCardAccount,
} from '../../../../../Reports/accountingExport/api/accountingExport';
import {
    CardOverviewResponse,
    ProviderOverview,
} from '../../../../../Reports/accountingExport/types';
import CardWorkspace from '../../../../components/admin/accountingExport/CardWorkspace';
import {
    CARD_ACCOUNT_BLOCKED_REASON,
    CARD_GUIDE,
    CARD_TABLE_FOOTNOTE,
} from '../../../../utils/accountingExportCopy';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(() => vi.fn()),
    useAppSelector: vi.fn(),
}));
vi.mock('@src/hooks/useFocusMode', () => ({
    useFocusMode: () => ({ active: false, enter: vi.fn(), exit: vi.fn(), toggle: vi.fn() }),
}));
vi.mock('../../../../../Reports/accountingExport/api/accountingExport', () => ({
    getTransactions: vi.fn(),
    getChart: vi.fn().mockResolvedValue({ accounts: [], vendors: [], taxes: [], syncedAt: 'now' }),
    syncChart: vi.fn(),
    exportRows: vi.fn(),
    retryExport: vi.fn(),
    setCardAccount: vi.fn(),
}));
vi.mock('../../../../../Reports/accountingExport/components/workspace/ConnectionCard', () => ({
    default: ({ exportDisabledReason, onGuide }: any) => (
        <div>
            <div data-testid="disabled-reason">{exportDisabledReason}</div>
            <button type="button" onClick={onGuide}>
                open-guide
            </button>
        </div>
    ),
}));
vi.mock('../../../../../Reports/accountingExport/components/workspace/MappingTable', () => ({
    default: ({ footnote, scrollX, overrides }: any) => (
        <div data-testid="table">
            {`${footnote}|${scrollX}|`}
            {overrides?.credit?.title}
        </div>
    ),
}));
vi.mock('../../../../../Reports/accountingExport/components/workspace/BucketTabs', () => ({
    default: () => null,
}));
vi.mock('../../../../../Reports/accountingExport/components/workspace/BulkApplyBar', () => ({
    default: () => null,
}));
vi.mock('../../../../../Reports/accountingExport/components/workspace/SwitchingPanel', () => ({
    default: () => null,
}));
vi.mock(
    '../../../../../Reports/accountingExport/components/workspace/SoftwareManagerModal',
    () => ({ default: () => null })
);
vi.mock('../../../../../Reports/accountingExport/components/common/GuideModal', () => ({
    default: ({ open, content }: any) =>
        open ? <div data-testid="guide">{content?.title}</div> : null,
}));
vi.mock('../../../../components/admin/accountingExport/CardFiltersBar', () => ({
    default: ({ cards }: any) => <div data-testid="filters">{cards.length}</div>,
}));
vi.mock('../../../../components/admin/accountingExport/CardAccountCard', () => ({
    default: ({ cardAccount, onSave }: any) => (
        <div>
            <div data-testid="card-account">{cardAccount?.name ?? 'none'}</div>
            <button type="button" onClick={() => onSave({ accountId: '1150' })}>
                save-account
            </button>
        </div>
    ),
}));

const activeProvider: ProviderOverview = {
    slug: 'zoho-books',
    name: 'Zoho Books',
    availability: 'AVAILABLE',
    integration: {
        id: '42',
        status: 'CONNECTED',
        organizationId: 'org',
        organizationName: 'Acme',
        currencyCode: 'INR',
        isActive: true,
        chartSyncedAt: null,
        lastErrorCode: null,
        lastError: null,
        lastErrorAt: null,
        connectedAt: null,
    },
};

const overview = (patch: Partial<CardOverviewResponse> = {}): CardOverviewResponse => ({
    access: { included: true, limit: null, used: 0, remaining: null },
    plan: { name: 'Peko+', renewsOn: null },
    active: 'zoho-books',
    providers: [activeProvider],
    states: [],
    cardAccount: null,
    cardAccountSuggestedName: 'Peko Corporate Card',
    ...patch,
});

const listing = (capped = false) => ({
    rows: [],
    count: 0,
    buckets: { all: 0, ready: 0, needsMapping: 0, failed: 0, exported: 0 },
    filters: {
        categories: [],
        cards: [{ last4: '1234', holderId: '42', holderName: 'Asha' }],
        members: [],
    },
    active: 'zoho-books' as const,
    cardAccount: null,
    capped,
});

const renderWorkspace = (
    data: CardOverviewResponse,
    refetchOverview = vi.fn().mockResolvedValue(undefined)
) => {
    render(
        <CardWorkspace
            payload={{ userId: 1, userType: 'corporate' }}
            overview={data}
            activeProvider={activeProvider}
            rateLimited={false}
            switching={null}
            actionLoading={false}
            refetchOverview={refetchOverview}
            onConnect={vi.fn()}
            onSelectOrganization={vi.fn()}
            onDisconnect={vi.fn().mockResolvedValue(true)}
            onActivate={vi.fn().mockResolvedValue(true)}
        />
    );
    return { refetchOverview };
};

beforeEach(() => {
    vi.clearAllMocks();
    (getTransactions as any).mockResolvedValue(listing());
});

describe('CardWorkspace', () => {
    it('blocks exports until the card account exists and hands the card columns and footnote to the table', async () => {
        renderWorkspace(overview());

        await waitFor(() => expect(screen.getByTestId('filters')).toHaveTextContent('1'));
        expect(screen.getByTestId('disabled-reason')).toHaveTextContent(
            CARD_ACCOUNT_BLOCKED_REASON
        );
        expect(screen.getByTestId('card-account')).toHaveTextContent('none');
        expect(screen.getByTestId('table')).toHaveTextContent(
            `${CARD_TABLE_FOOTNOTE}|2720|* Credit account`
        );
    });

    it('lifts the block once the account is set and opens the card guide', async () => {
        renderWorkspace(overview({ cardAccount: { id: '1150', name: 'Peko Corporate Card' } }));

        await waitFor(() => expect(screen.getByTestId('filters')).toHaveTextContent('1'));
        expect(screen.getByTestId('disabled-reason')).toHaveTextContent('Select at least one row');
        expect(screen.getByTestId('card-account')).toHaveTextContent('Peko Corporate Card');

        fireEvent.click(screen.getByText('open-guide'));
        expect(screen.getByTestId('guide')).toHaveTextContent(CARD_GUIDE.title);
    });

    it('saves the account through the API, then refreshes the overview and the listing', async () => {
        (setCardAccount as any).mockResolvedValue({
            cardAccount: { id: '1150', name: 'Peko Corporate Card' },
        });
        const { refetchOverview } = renderWorkspace(overview());
        await waitFor(() => expect(getTransactions).toHaveBeenCalledTimes(1));

        await act(async () => {
            fireEvent.click(screen.getByText('save-account'));
        });

        expect(setCardAccount).toHaveBeenCalledWith(
            { userId: 1, userType: 'corporate' },
            'zoho-books',
            { accountId: '1150' }
        );
        expect(refetchOverview).toHaveBeenCalled();
        await waitFor(() => expect(getTransactions).toHaveBeenCalledTimes(2));
    });

    it('tells the corporate when the range was cut at the index cap', async () => {
        (getTransactions as any).mockResolvedValue(listing(true));
        renderWorkspace(overview());

        await waitFor(() => expect(screen.getByText(/narrow the date range/i)).toBeInTheDocument());
    });
});
