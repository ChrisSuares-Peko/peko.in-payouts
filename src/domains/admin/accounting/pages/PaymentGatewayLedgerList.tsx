import { ReactNode, useMemo, useState } from 'react';

import {
    ClockCircleOutlined,
    MinusCircleOutlined,
    PlusCircleOutlined,
    ReloadOutlined,
    RightOutlined,
    SearchOutlined,
    SwapOutlined,
    WarningOutlined,
} from '@ant-design/icons';
import { Button, Col, Flex, Input, Pagination, Row, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import StatusPill from '../components/common/StatusPill';
import KpiCard from '../components/dashboard/KpiCard';
import { banksStatusPill } from '../components/ledgers/bankTransferColumns';
import {
    BANKS_LEDGER_ID,
    BANKS_LEDGER_SUBTITLE,
    LEDGER_LEAF_BY_KIND,
    LedgerListProps,
    accountingLedgerPath,
} from '../config/ledgerPaths';
import { faqHint, withFaqTitles } from '../faq/FaqHint';
import { useBankTransferSummary } from '../hooks/useBankTransferLedger';
import { usePaymentGatewayList } from '../hooks/usePaymentGatewayLedger';
import {
    BanksLedgerRow,
    PaymentGatewayKpis,
    PaymentGatewayRow,
} from '../types/paymentGatewayLedger';
import { PillMeta, formatInr } from '../utils/commission';
import { plural } from '../utils/text';

const PAGE_SIZE = 10;

export const gatewayStatusPill = (gateway: PaymentGatewayRow): PillMeta =>
    gateway.outstanding > 0
        ? { label: 'Settlement pending', tone: 'warning' }
        : { label: 'Reconciled', tone: 'success' };

type KpiDefinition = {
    key: keyof PaymentGatewayKpis;
    title: string;
    icon: ReactNode;
    kind: 'count' | 'amount';
    tone?: 'danger' | 'warning';
};

export const KPI_CARDS: KpiDefinition[] = [
    { key: 'totalGateways', title: 'Gateways', icon: <SwapOutlined />, kind: 'count' },
    {
        key: 'outstandingTotal',
        title: 'Yet To Receive',
        icon: <ClockCircleOutlined />,
        kind: 'amount',
    },
    {
        key: 'awaitingSettlement',
        title: 'Awaiting Settlement',
        icon: <WarningOutlined />,
        kind: 'count',
        tone: 'warning',
    },
    {
        key: 'collectedThisMonth',
        title: 'Collected This Month',
        icon: <PlusCircleOutlined />,
        kind: 'amount',
    },
    {
        key: 'receivedThisMonth',
        title: 'Received This Month',
        icon: <MinusCircleOutlined />,
        kind: 'amount',
    },
];

// Banks sits in the list as one line beside the gateways: a transfer lands in Peko's own
// account, so it has nothing to receive, no charges and nothing outstanding.
export type BanksListRow = BanksLedgerRow & { kind: 'banks' };

export type GatewayListRow = PaymentGatewayRow | BanksListRow;

export const isBanksRow = (row: GatewayListRow): row is BanksListRow =>
    'kind' in row && row.kind === 'banks';

export const banksListSubtitle = (bank: BanksLedgerRow) =>
    `${BANKS_LEDGER_SUBTITLE} · ${formatNumberWithLocalString(bank.accountCount, 0, 0)} ${plural(
        bank.accountCount,
        'account',
        'accounts'
    )}`;

const NOT_APPLICABLE = '—';

export const gatewayListColumns: ColumnsType<GatewayListRow> = [
    {
        title: 'Gateway',
        key: 'gatewayName',
        width: 240,
        render: (_, row) => (
            <Flex vertical>
                <Typography.Text className="font-medium">{row.gatewayName}</Typography.Text>
                <Typography.Text className="text-xs text-navTextColor">
                    {isBanksRow(row) ? banksListSubtitle(row) : row.gatewayAccountId}
                </Typography.Text>
            </Flex>
        ),
    },
    {
        title: 'Collected',
        key: 'collected',
        width: 160,
        render: (_, row) => formatInr(isBanksRow(row) ? row.received : row.collected),
    },
    {
        title: 'Received',
        key: 'received',
        width: 150,
        render: (_, row) => (isBanksRow(row) ? NOT_APPLICABLE : formatInr(row.received)),
    },
    {
        title: 'Charges',
        key: 'fees',
        width: 150,
        render: (_, row) => (isBanksRow(row) ? NOT_APPLICABLE : formatInr(row.fees)),
    },
    {
        title: 'Yet To Receive',
        key: 'outstanding',
        width: 170,
        render: (_, row) =>
            isBanksRow(row) ? (
                NOT_APPLICABLE
            ) : (
                <span className={row.outstanding < 0 ? 'text-red-600' : undefined}>
                    {formatInr(row.outstanding)}
                </span>
            ),
    },
    {
        title: 'Status',
        key: 'status',
        width: 160,
        render: (_, row) => (
            <StatusPill {...(isBanksRow(row) ? banksStatusPill(row) : gatewayStatusPill(row))} />
        ),
    },
    { title: '', key: 'chevron', width: 60, render: () => <RightOutlined /> },
];

export const formatKpi = (card: KpiDefinition, value: number) =>
    card.kind === 'amount' ? formatInr(value) : formatNumberWithLocalString(value, 0, 0);

// Banks appears the moment a transfer is recorded, the way a gateway appears once the journal
// has posted to it, and answers a search that names it.
export const showBanksLine = (bank: BanksLedgerRow | null, searchText: string) =>
    Boolean(
        bank &&
        (bank.transferCount > 0 || bank.awaitingJournalCount > 0) &&
        (!searchText || /bank/i.test(searchText))
    );

const PaymentGatewayLedgerList = ({ openTab, intro }: LedgerListProps) => {
    const navigate = useNavigate();
    const leaf = LEDGER_LEAF_BY_KIND.payment_gateways;
    const [filters, setFilters] = useState({ page: 1, itemsPerPage: PAGE_SIZE, searchText: '' });
    const { searchText, updateSearchText } = useDebounceSearch(setFilters);
    const { gateways, kpis, count, generatedAt, isLoading, isRefreshing, refresh } =
        usePaymentGatewayList(filters);
    const { bank, refetch: refetchBank } = useBankTransferSummary();

    const cards = useMemo(
        () =>
            KPI_CARDS.map(card => ({
                key: card.key,
                title: card.title,
                icon: card.icon,
                tone: card.tone,
                value: formatKpi(card, kpis ? Number(kpis[card.key]) || 0 : 0),
            })),
        [kpis]
    );

    const rows = useMemo<GatewayListRow[]>(
        () =>
            filters.page === 1 && showBanksLine(bank, filters.searchText) && bank
                ? [{ ...bank, kind: 'banks' }, ...gateways]
                : gateways,
        [bank, gateways, filters.page, filters.searchText]
    );

    const refreshAll = () => {
        refresh();
        refetchBank();
    };

    // A gateway is its chart-of-accounts row, so one only appears once the journal has
    // actually posted to it. An empty list means no gateway account has been set up.
    const emptyText = filters.searchText
        ? 'No gateways match your search.'
        : 'No payment gateway has been posted to yet.';

    return (
        <Flex vertical gap={16}>
            <Row gutter={[20, 20]}>
                {cards.map(card => (
                    <Col key={card.key} xs={24} sm={12} xl={6}>
                        <KpiCard
                            title={card.title}
                            value={card.value}
                            icon={card.icon}
                            tone={card.tone}
                            help={faqHint('Payment Gateways', 'KPIs', card.title)}
                        />
                    </Col>
                ))}
            </Row>
            <div className="border-t border-solid border-borderCard" />
            <Flex justify="space-between" align="center" gap={16} wrap="wrap">
                <Typography.Text className="text-[13px] text-textBody max-w-[640px]">
                    {intro ?? leaf.intro}
                </Typography.Text>
                <Flex align="center" gap={12} wrap="wrap">
                    {generatedAt && (
                        <Typography.Text className="text-[13px] text-textBody">
                            Updated {dayjs(generatedAt).format('DD MMM YYYY, HH:mm')}
                        </Typography.Text>
                    )}
                    <Button icon={<ReloadOutlined />} loading={isRefreshing} onClick={refreshAll}>
                        Refresh
                    </Button>
                    <Input
                        allowClear
                        prefix={<SearchOutlined className="text-navTextColor" />}
                        placeholder="Search gateways"
                        value={searchText}
                        onChange={updateSearchText}
                        className="w-full sm:w-72"
                    />
                </Flex>
            </Flex>
            <GenericTable
                rowKey={(record: GatewayListRow) => record.gatewayAccountId}
                columns={withFaqTitles(gatewayListColumns, 'Payment Gateways', 'List')}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{ emptyText }}
                rowClassName="cursor-pointer"
                onRow={(record: GatewayListRow) => ({
                    onClick: () =>
                        navigate(
                            isBanksRow(record)
                                ? accountingLedgerPath('payment_gateways', BANKS_LEDGER_ID)
                                : accountingLedgerPath(
                                      'payment_gateways',
                                      record.gatewayAccountId,
                                      openTab
                                  )
                        ),
                })}
            />
            <Pagination
                current={filters.page}
                pageSize={PAGE_SIZE}
                total={count}
                onChange={page => setFilters(prev => ({ ...prev, page }))}
                showSizeChanger={false}
                hideOnSinglePage
                className="text-end justify-end"
            />
        </Flex>
    );
};

export default PaymentGatewayLedgerList;
