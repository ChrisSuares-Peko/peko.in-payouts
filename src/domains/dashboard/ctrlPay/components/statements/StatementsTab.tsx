import { useCallback, useMemo, useState } from 'react';

import { FileExcelOutlined, FilePdfOutlined } from '@ant-design/icons';
import { Button, DatePicker, Segmented, Typography } from 'antd';
import { ColumnsType } from 'antd/lib/table';
import dayjs, { Dayjs } from 'dayjs';
import { saveAs } from 'file-saver';

import GenericTable from '@components/atomic/GenericTable';
import StatementSummaryCards from '@domains/dashboard/corporateCards/components/landingPage/statement/StatementSummaryCards';
import { downloadCsv } from '@domains/dashboard/corporateCards/utils/csv';
import { StatementSummary } from '@domains/dashboard/corporateCards/utils/types';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getCompanyProfile, getStatement, getWalletOverview } from '../../api/ctrlPayApi';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { WalletTransaction } from '../../types';
import { TRANSACTIONS_PAGE_SIZE } from '../../utils/constants';
import { countLabel, formatDate, formatInr, sanitizeCsvCell } from '../../utils/format';
import {
    customRange,
    presetRange,
    STATEMENT_PRESETS,
    StatementPreset,
} from '../../utils/statementRanges';
import { statementDescription, statementReference } from '../../utils/transactions';
import LoadFailed from '../common/LoadFailed';
import TabHeader from '../common/TabHeader';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const CSV_HEADERS = [
    'Date',
    'Description',
    'Debit (INR)',
    'Credit (INR)',
    'Balance (INR)',
    'Reference',
    'Note',
];

const COLUMNS: ColumnsType<WalletTransaction> = [
    {
        title: 'Date',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 120,
        render: (createdAt: string) => (
            <Text className="whitespace-nowrap text-sm">{formatDate(createdAt)}</Text>
        ),
    },
    {
        title: 'Description',
        dataIndex: 'counterpartyName',
        key: 'description',
        width: 300,
        render: (_: string, txn: WalletTransaction) => (
            <Text className="text-sm text-textHeadings">{statementDescription(txn)}</Text>
        ),
    },
    {
        title: 'Debit',
        dataIndex: 'amount',
        key: 'debit',
        width: 130,
        render: (amount: number, txn: WalletTransaction) =>
            txn.kind === 'Spend' ? formatInr(amount) : '—',
    },
    {
        title: 'Credit',
        dataIndex: 'amount',
        key: 'credit',
        width: 130,
        render: (amount: number, txn: WalletTransaction) =>
            txn.kind === 'Load' ? formatInr(amount) : '—',
    },
    {
        title: 'Balance',
        dataIndex: 'balanceAfter',
        key: 'balanceAfter',
        width: 140,
        render: (balanceAfter: number | null) =>
            balanceAfter === null ? '—' : formatInr(balanceAfter),
    },
    {
        title: 'Reference',
        dataIndex: 'id',
        key: 'reference',
        width: 190,
        render: (_: string, txn: WalletTransaction) => statementReference(txn),
    },
    {
        title: 'Note',
        dataIndex: 'note',
        key: 'note',
        width: 220,
        render: (note: string) => note || '—',
    },
];

type RangeKey = StatementPreset | 'custom';

const StatementsTab = () => {
    const dispatch = useAppDispatch();
    const [rangeKey, setRangeKey] = useState<RangeKey>('thisMonth');
    const [customDates, setCustomDates] = useState<[Dayjs, Dayjs] | null>(null);
    const [page, setPage] = useState(1);
    const [isPreparingPdf, setIsPreparingPdf] = useState(false);

    const range = useMemo(
        () =>
            rangeKey === 'custom' && customDates
                ? customRange(customDates[0], customDates[1])
                : presetRange(rangeKey === 'custom' ? 'thisMonth' : rangeKey),
        [rangeKey, customDates]
    );

    const fetchStatement = useCallback(() => getStatement(range), [range]);
    const { data: statement, isLoading, retry } = useCtrlPayResource(fetchStatement);
    const { data: company } = useCtrlPayResource(getCompanyProfile);
    const { data: overview } = useCtrlPayResource(getWalletOverview);

    const summaryItems: StatementSummary[] = statement
        ? [
              {
                  key: 'opening',
                  icon: 'wallet',
                  tone: 'lilac',
                  label: 'Opening balance',
                  value: formatInr(statement.openingBalance),
                  caption: formatDate(statement.from),
              },
              {
                  key: 'in',
                  icon: 'in',
                  tone: 'rose',
                  label: 'Money in',
                  value: formatInr(statement.moneyIn),
                  caption: 'Loads and refunds',
              },
              {
                  key: 'out',
                  icon: 'out',
                  tone: 'mint',
                  label: 'Money out',
                  value: formatInr(statement.moneyOut),
                  caption: countLabel(statement.debitCount, 'transaction'),
              },
              {
                  key: 'closing',
                  icon: 'check',
                  tone: 'lavender',
                  label: 'Closing balance',
                  value: formatInr(statement.closingBalance),
                  caption: formatDate(statement.to),
              },
          ]
        : [];

    const rows = statement?.rows ?? [];
    const pageRows = rows.slice((page - 1) * TRANSACTIONS_PAGE_SIZE, page * TRANSACTIONS_PAGE_SIZE);
    const fileStem = `ctrlpay-statement-${range.from}-to-${range.to}`;

    const handleExcel = () => {
        downloadCsv(
            `${fileStem}.csv`,
            CSV_HEADERS,
            rows.map(txn =>
                [
                    formatDate(txn.createdAt),
                    statementDescription(txn),
                    txn.kind === 'Spend' ? txn.amount : '',
                    txn.kind === 'Load' ? txn.amount : '',
                    txn.balanceAfter ?? '',
                    statementReference(txn),
                    txn.note,
                ].map(sanitizeCsvCell)
            )
        );
    };

    const handlePdf = async () => {
        if (!statement || !company || !overview) return;
        setIsPreparingPdf(true);
        try {
            const { buildStatementPdf } = await import('./statementPdf');
            const blob = await buildStatementPdf({ statement, company, vpa: overview.vpa });
            saveAs(blob, `${fileStem}.pdf`);
        } catch {
            dispatch(
                showToast({
                    variant: 'error',
                    description: 'Could not prepare the statement PDF. Please try again.',
                })
            );
        } finally {
            setIsPreparingPdf(false);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <TabHeader
                title="Statements"
                description="The wallet ledger for any period, with opening and closing balances."
                actions={
                    <>
                        <Button
                            icon={<FilePdfOutlined />}
                            onClick={handlePdf}
                            loading={isPreparingPdf}
                            disabled={!statement || !company || !overview}
                            className="font-medium"
                        >
                            PDF
                        </Button>
                        <Button
                            icon={<FileExcelOutlined />}
                            onClick={handleExcel}
                            disabled={!statement}
                            className="font-medium"
                        >
                            Excel
                        </Button>
                    </>
                }
            />

            <div className="flex flex-col gap-3 rounded-2xl border border-borderCard bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="overflow-x-auto">
                    <Segmented
                        value={rangeKey}
                        options={STATEMENT_PRESETS.map(preset => ({
                            label: preset.label,
                            value: preset.key,
                        }))}
                        onChange={value => {
                            setRangeKey(value as StatementPreset);
                            setCustomDates(null);
                            setPage(1);
                        }}
                    />
                </div>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                    <Text className="whitespace-nowrap text-sm text-textBody">Or pick dates</Text>
                    <RangePicker
                        value={customDates}
                        format="DD MMM YYYY"
                        disabledDate={current => current > dayjs().endOf('day')}
                        onChange={dates => {
                            if (dates?.[0] && dates?.[1]) {
                                setCustomDates([dates[0], dates[1]]);
                                setRangeKey('custom');
                            } else {
                                setCustomDates(null);
                                setRangeKey('thisMonth');
                            }
                            setPage(1);
                        }}
                    />
                </div>
            </div>

            <StatementSummaryCards items={summaryItems} loading={isLoading} />

            <div className="overflow-x-auto rounded-2xl border border-borderCard bg-white p-5">
                <GenericTable
                    columns={COLUMNS}
                    dataSource={pageRows}
                    loading={isLoading}
                    rowKey="id"
                    locale={{
                        emptyText:
                            !isLoading && !statement ? (
                                <LoadFailed
                                    message="We could not load this statement."
                                    onRetry={retry}
                                />
                            ) : (
                                'No transactions in this period'
                            ),
                    }}
                    pagination={{
                        current: page,
                        pageSize: TRANSACTIONS_PAGE_SIZE,
                        total: rows.length,
                        onChange: setPage,
                    }}
                />
            </div>
        </div>
    );
};

export default StatementsTab;
