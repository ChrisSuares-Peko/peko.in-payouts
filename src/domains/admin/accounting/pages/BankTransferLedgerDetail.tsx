import { ReactNode, useCallback, useMemo, useState } from 'react';

import { CreditCardOutlined, SwapOutlined } from '@ant-design/icons';
import { Alert, Breadcrumb, Button, Card, DatePicker, Flex, Skeleton, Typography } from 'antd';
import dayjs from 'dayjs';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { paths } from '@src/routes/paths';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import BankPostpaidTabPanel from '../components/ledgers/BankPostpaidTabPanel';
import { banksStatusPill } from '../components/ledgers/bankTransferColumns';
import BankTransferTabPanel from '../components/ledgers/BankTransferTabPanel';
import SummaryStrip, { SummaryItem } from '../components/serviceDetail/SummaryStrip';
import {
    BANKS_LEDGER_ID,
    BANKS_LEDGER_LABEL,
    BANKS_LEDGER_SUBTITLE,
    BANKS_LEDGER_TABS,
    BANKS_TAB_LABELS,
    LEDGER_LEAF_BY_KIND,
    LEDGER_TABS,
    LEDGER_TAB_LABELS,
    LedgerTabKey,
    accountingLedgerPath,
} from '../config/ledgerPaths';
import { accountingLeafPath } from '../config/servicePaths';
import { DrillPanel, DrillTab, useAccountingDrillPanel } from '../context/AccountingShellContext';
import { useBankTransferSummary } from '../hooks/useBankTransferLedger';
import { BankTransferSummary } from '../types/paymentGatewayLedger';
import { formatInr } from '../utils/commission';

const DATE_FORMAT = 'YYYY-MM-DD';

export const BANKS_SUMMARY_FAQ_TAB = 'Banks Summary';

const count = (value: number | undefined) => formatNumberWithLocalString(Number(value) || 0, 0, 0);

export const bankSummaryItems = (summary: BankTransferSummary): SummaryItem[] => [
    { label: 'Received via Bank', value: formatInr(summary.received) },
    { label: 'Transfers', value: count(summary.transferCount) },
    {
        label: 'Awaiting Journal',
        value: count(summary.awaitingJournalCount),
        tone: summary.awaitingJournalCount > 0 ? 'warning' : 'default',
    },
    { label: 'Received To Date', value: formatInr(summary.receivedToDate) },
    {
        label: 'Last Transfer',
        value: summary.lastTransferDate
            ? dayjs(summary.lastTransferDate).format('DD MMM YYYY')
            : 'None yet',
    },
    { label: 'Bank Accounts', value: count((summary.accounts || []).length) },
];

export const bankSummaryScopeNote = (range: { from: string; to: string }) =>
    `Received via Bank, Transfers and Last Transfer cover ${dayjs(range.from).format(
        'DD MMM YYYY'
    )} to ${dayjs(range.to).format(
        'DD MMM YYYY'
    )}. Received To Date and Awaiting Journal are standing figures. Every figure counts orders paid by bank transfer and Postpaid bills paid by bank transfer: a transfer counts once its accounting entry has reached the books, and one still waiting for its entry is counted under Awaiting Journal.`;

export const POSTPAID_TOTALS_MISSING =
    'Postpaid bill payments could not be loaded, so these figures cover orders paid by bank transfer only. Refresh in a moment.';

const TAB_ICONS: Partial<Record<LedgerTabKey, ReactNode>> = {
    [LEDGER_TABS.transactions]: <SwapOutlined />,
    [LEDGER_TABS.postpaid]: <CreditCardOutlined />,
};

const BankTransferLedgerDetail = () => {
    const { tab } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const leaf = LEDGER_LEAF_BY_KIND.payment_gateways;
    const listPath = accountingLeafPath(leaf.slug);

    // A dashboard card can open this page on the exact dates it was computed from.
    const [range, setRange] = useState(() => {
        const from = searchParams.get('from');
        const to = searchParams.get('to');
        return from && to
            ? { from, to }
            : {
                  from: dayjs().subtract(1, 'month').format(DATE_FORMAT),
                  to: dayjs().format(DATE_FORMAT),
              };
    });

    const { bank, summary, isLoading, failed } = useBankTransferSummary(range);

    const tabs = useMemo<DrillTab[]>(
        () =>
            BANKS_LEDGER_TABS.map(key => ({
                key,
                label: BANKS_TAB_LABELS[key] || LEDGER_TAB_LABELS[key],
                icon: TAB_ICONS[key],
            })),
        []
    );
    const activeTab = BANKS_LEDGER_TABS.find(key => key === tab);

    const onTabChange = useCallback(
        (key: string) =>
            navigate(
                accountingLedgerPath('payment_gateways', BANKS_LEDGER_ID, key as LedgerTabKey)
            ),
        [navigate]
    );

    const panel = useMemo<DrillPanel | null>(() => {
        if (!bank || !activeTab) return null;
        return {
            backTo: listPath,
            backLabel: leaf.backLabel,
            title: BANKS_LEDGER_LABEL,
            subtitle: BANKS_LEDGER_SUBTITLE,
            status: banksStatusPill(bank),
            tabs,
            activeKey: activeTab,
            onTabChange,
        };
    }, [bank, activeTab, listPath, leaf.backLabel, tabs, onTabChange]);

    useAccountingDrillPanel(panel);

    if (!activeTab) {
        return <Navigate to={accountingLedgerPath('payment_gateways', BANKS_LEDGER_ID)} replace />;
    }

    if (isLoading) {
        return <Skeleton active paragraph={{ rows: 8 }} />;
    }

    if (failed || !bank || !summary) {
        return (
            <Card className="rounded-xl border border-borderCard shadow-none text-center">
                <Typography.Title level={5} className="!text-textHeadings">
                    Bank transfers could not be loaded
                </Typography.Title>
                <Typography.Text className="block mb-4 text-textBody">
                    Please try again in a moment.
                </Typography.Text>
                <Button type="primary" onClick={() => navigate(listPath)}>
                    Back to {leaf.label}
                </Button>
            </Card>
        );
    }

    return (
        <div>
            <Breadcrumb
                className="mb-5 text-sm"
                items={[
                    { title: <Link to={paths.systemUser.accounting}>Accounting</Link> },
                    { title: <Link to={listPath}>{leaf.label}</Link> },
                    { title: <span className="text-brandColor">{BANKS_LEDGER_LABEL}</span> },
                ]}
            />
            {summary.postpaidUnavailable && (
                <Alert className="mb-4" type="warning" showIcon message={POSTPAID_TOTALS_MISSING} />
            )}
            <Flex justify="end" className="mb-4">
                <DatePicker.RangePicker
                    allowClear={false}
                    format={DATE_FORMAT}
                    value={[dayjs(range.from), dayjs(range.to)]}
                    onChange={values => {
                        if (!values || !values[0] || !values[1]) return;
                        setRange({
                            from: values[0].format(DATE_FORMAT),
                            to: values[1].format(DATE_FORMAT),
                        });
                    }}
                />
            </Flex>
            <SummaryStrip
                items={bankSummaryItems(summary)}
                footnote={bankSummaryScopeNote(range)}
                faq={{ screen: 'Payment Gateways', tab: BANKS_SUMMARY_FAQ_TAB }}
            />
            <Flex vertical gap={16} className="mt-5">
                {activeTab === LEDGER_TABS.postpaid ? (
                    <BankPostpaidTabPanel
                        key={`${BANKS_LEDGER_ID}:${activeTab}`}
                        range={range}
                        accounts={summary.accounts}
                    />
                ) : (
                    <BankTransferTabPanel
                        key={`${BANKS_LEDGER_ID}:${activeTab}`}
                        range={range}
                        accounts={summary.accounts}
                    />
                )}
            </Flex>
        </div>
    );
};

export default BankTransferLedgerDetail;
