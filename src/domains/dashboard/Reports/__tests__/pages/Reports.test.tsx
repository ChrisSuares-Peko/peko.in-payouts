import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';
import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

import Reports from '../../pages/Reports';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(() => vi.fn()),
}));
vi.mock('@utils/checkAccess', () => ({ checkSubServiceAccessCorporate: vi.fn() }));
// vi.mock('../../hooks/useGetReportsApi', () => ({
//     useGetReportsApi: () => ({
//         orderCount: 0,
//         orderData: [],
//         orderLoading: false,
//         initailLoader: false,
//     }),
// }));
vi.mock('../../hooks/useGetCashbackData', () => ({ useGetCashbackData: () => ({}) }));
vi.mock('../../hooks/useGetCategories', () => ({ useGetCategories: () => ({ category: [] }) }));
// vi.mock('../../hooks/useGetSubscription', () => ({
//     useGetSubscription: () => ({ subscription: [] }),
// }));
// vi.mock('../../hooks/useSubscriptionApi', () => ({
//     useSubscriptionApi: () => ({
//         subscriptionCount: 0,
//         subscriptionData: [],
//         subscriptionLoading: false,
//     }),
// }));
// vi.mock('../../components/ReportTables', () => ({ default: () => <div>transactions-table</div> }));
// vi.mock('../../components/SubscriptionReportTables', () => ({
//     default: () => <div>subscriptions-table</div>,
// }));
vi.mock('../../accountingExport/components/AccountingExportTab', () => ({
    default: () => <div>accounting-export-tab</div>,
}));
vi.mock('../../allTransactions/components/AllTransactionsTab', () => ({
    default: ({ initialFrom, initialTo }: { initialFrom: string; initialTo: string }) => (
        <div>{`all-transactions-tab ${initialFrom} ${initialTo}`}</div>
    ),
}));
vi.mock('../../bills/components/BillsTab', () => ({
    default: ({ initialFrom, initialTo }: { initialFrom: string; initialTo: string }) => (
        <div>{`bills-tab ${initialFrom} ${initialTo}`}</div>
    ),
}));

const ALL_TRANSACTIONS_TAB = /^all-transactions-tab \d{4}-\d{2}-\d{2} \d{4}-\d{2}-\d{2}$/;

const SCHEDULING_REPORTS_PATH = '/settings?activeTab=scheduling-reports';

const mockUser = (roleName: string, focusLabel: string | null = null) =>
    (useAppSelector as any).mockImplementation((selector: any) =>
        selector({
            reducer: {
                user: { user: { roleName } },
                auth: { id: 1, role: 'corporate' },
                focusMode: { label: focusLabel },
            },
        })
    );

const renderReports = (search = '') =>
    render(
        <MemoryRouter initialEntries={[`/reports${search}`]}>
            <Routes>
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<div>settings-page</div>} />
            </Routes>
        </MemoryRouter>
    );

const tabLabels = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('.ant-tabs-tab')).map(tab => tab.textContent);

const schedulingLink = () => screen.queryByText('Scheduling Reports')?.closest('a');

beforeEach(() => {
    vi.clearAllMocks();
    (checkSubServiceAccessCorporate as any).mockReturnValue(true);
    mockUser('corporate');
});

describe('Reports tabs', () => {
    it('lists the Accounting Export tab with its New tag when the permission tree allows it', () => {
        renderReports();

        expect(screen.getByText('Accounting Export')).toBeInTheDocument();
        expect(screen.getByText('New')).toBeInTheDocument();
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith('Reports', 'Accounting Export');
    });

    it('opens the Accounting Export tab from the activeTab query parameter', () => {
        renderReports('?activeTab=accounting-export');

        expect(screen.getByText('accounting-export-tab')).toBeInTheDocument();
    });

    it('hides the tab when the sub-label is switched off', () => {
        (checkSubServiceAccessCorporate as any).mockImplementation(
            (_: string, label: string) => label !== 'Accounting Export'
        );
        renderReports();

        expect(screen.queryByText('Accounting Export')).toBeNull();
        expect(screen.getByText('All Transactions')).toBeInTheDocument();
    });

    it('shows only All Transactions to a corporate sub user', () => {
        mockUser('corporate sub user');
        const { container } = renderReports();

        expect(tabLabels(container)).toEqual(['All Transactions']);
        expect(screen.getByText(ALL_TRANSACTIONS_TAB)).toBeInTheDocument();
    });

    it('lists the Bills tab when the permission tree grants the Bills sub-label', () => {
        renderReports();

        expect(screen.getByText('Bills')).toBeInTheDocument();
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith('Reports', 'Bills');
    });

    it('hides the Bills tab until the Bills sub-label is granted', () => {
        (checkSubServiceAccessCorporate as any).mockImplementation(
            (_: string, label: string) => label !== 'Bills'
        );
        renderReports();

        expect(screen.queryByText('Bills')).toBeNull();
        expect(screen.getByText('Accounting Export')).toBeInTheDocument();
    });

    it('opens the Bills tab from the activeTab query parameter over the last month', () => {
        renderReports('?activeTab=bills');

        expect(
            screen.getByText(/^bills-tab \d{4}-\d{2}-\d{2} \d{4}-\d{2}-\d{2}$/)
        ).toBeInTheDocument();
    });

    it('lists All Transactions first, without the Transactions, Subscription Transactions or Scheduling Reports tabs', () => {
        const { container } = renderReports();

        expect(tabLabels(container)).toEqual(['All Transactions', 'Bills', 'Accounting ExportNew']);
        expect(screen.queryByText('Transactions')).toBeNull();
        expect(screen.queryByText('Subscription Transactions')).toBeNull();
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith('Reports', 'All Transactions');
        expect(checkSubServiceAccessCorporate).not.toHaveBeenCalledWith('Reports', 'Transactions');
    });

    it('opens All Transactions by default over the last month', () => {
        renderReports();

        expect(screen.getByText(ALL_TRANSACTIONS_TAB)).toBeInTheDocument();
    });

    it('hides the All Transactions tab until its sub-label is granted', () => {
        (checkSubServiceAccessCorporate as any).mockImplementation(
            (_: string, label: string) => label !== 'All Transactions'
        );
        renderReports();

        expect(screen.queryByText('All Transactions')).toBeNull();
        expect(screen.getByText('Bills')).toBeInTheDocument();
    });

    it.each(['all-transactions', 'transactions', 'subscription-transactions'])(
        'lands on All Transactions for the activeTab query %s',
        search => {
            renderReports(`?activeTab=${search}`);

            expect(screen.getByText(ALL_TRANSACTIONS_TAB)).toBeInTheDocument();
        }
    );
});

describe('Scheduling Reports entry point', () => {
    it('links to Scheduling Reports under Settings from the top right when its sub-label is granted', () => {
        renderReports();

        expect(schedulingLink()).toHaveAttribute('href', SCHEDULING_REPORTS_PATH);
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith(
            'Settings',
            'Scheduling Reports'
        );
        expect(checkSubServiceAccessCorporate).not.toHaveBeenCalledWith(
            'Reports',
            'Scheduling Reports'
        );
    });

    it('hides the link until the Scheduling Reports sub-label is granted', () => {
        (checkSubServiceAccessCorporate as any).mockImplementation(
            (_: string, label: string) => label !== 'Scheduling Reports'
        );
        renderReports();

        expect(schedulingLink()).toBeUndefined();
        expect(screen.getByText('All Transactions')).toBeInTheDocument();
    });

    it('sends an old scheduling-reports link on to Settings', () => {
        renderReports('?activeTab=scheduling-reports');

        expect(screen.getByText('settings-page')).toBeInTheDocument();
    });
});

describe('Reports focus mode', () => {
    it('keeps the active tab mounted but hides the page title, the Scheduling Reports link and the tab bar', () => {
        mockUser('corporate', 'Accounting Export');

        renderReports('?activeTab=accounting-export');

        expect(screen.getByText('accounting-export-tab')).toBeInTheDocument();
        expect(screen.queryByText('Reports')).not.toBeInTheDocument();
        expect(schedulingLink()).toBeUndefined();
        expect(screen.queryByText('All Transactions')).not.toBeInTheDocument();
    });
});
