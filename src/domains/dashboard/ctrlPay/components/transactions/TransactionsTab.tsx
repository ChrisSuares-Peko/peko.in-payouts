import { useCallback, useMemo, useState } from 'react';

import { DownloadOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import dayjs from 'dayjs';

import { downloadCsv } from '@domains/dashboard/corporateCards/utils/csv';
import { useAppDispatch } from '@src/hooks/store';
import useDebounce from '@src/hooks/useDebounce';
import { showToast } from '@src/slices/apiSlice';

import TransactionDetailDrawer from './TransactionDetailDrawer';
import TransactionFilters, {
    EMPTY_TRANSACTION_FILTERS,
    TransactionFilterValues,
} from './TransactionFilters';
import TransactionsTable from './TransactionsTable';
import { getTransactionMethods, getTransactions, listTransactions } from '../../api/ctrlPayApi';
import { failureMessage } from '../../api/errors';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { TransactionQuery, WalletTransaction } from '../../types';
import { TRANSACTIONS_PAGE_SIZE } from '../../utils/constants';
import { formatDate, formatTime, sanitizeCsvCell } from '../../utils/format';
import TabHeader from '../common/TabHeader';

const CSV_HEADERS = [
    'Date',
    'Time',
    'Type',
    'Paid to / from',
    'UPI ID',
    'Amount (INR)',
    'Status',
    'Method',
    'Transaction ID',
    'UPI RRN',
    'Balance after (INR)',
    'Note',
];

const toCsvRow = (txn: WalletTransaction): (string | number)[] =>
    [
        formatDate(txn.createdAt),
        formatTime(txn.createdAt),
        txn.kind,
        txn.counterpartyName,
        txn.counterpartyVpa,
        txn.kind === 'Spend' ? -txn.amount : txn.amount,
        txn.status,
        txn.methodLabel,
        txn.reference,
        txn.upiRrn,
        txn.balanceAfter ?? '',
        txn.note,
    ].map(sanitizeCsvCell);

const TransactionsTab = () => {
    const dispatch = useAppDispatch();
    const [filters, setFilters] = useState<TransactionFilterValues>(EMPTY_TRANSACTION_FILTERS);
    const [page, setPage] = useState(1);
    const [viewing, setViewing] = useState<WalletTransaction | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const debouncedSearch = useDebounce(filters.search, 400);

    const criteria = useMemo<Omit<TransactionQuery, 'page' | 'pageSize'>>(
        () => ({
            from: filters.range?.[0].format('YYYY-MM-DD'),
            to: filters.range?.[1].format('YYYY-MM-DD'),
            kind: filters.kind,
            method: filters.method,
            status: filters.status,
            search: debouncedSearch.trim() || undefined,
        }),
        [filters.range, filters.kind, filters.method, filters.status, debouncedSearch]
    );

    const fetchPage = useCallback(
        () => getTransactions({ ...criteria, page, pageSize: TRANSACTIONS_PAGE_SIZE }),
        [criteria, page]
    );
    const { data, isLoading, retry } = useCtrlPayResource(fetchPage);
    const methods = useCtrlPayResource(getTransactionMethods);

    const updateFilters = (patch: Partial<TransactionFilterValues>) => {
        setFilters(previous => ({ ...previous, ...patch }));
        setPage(1);
    };

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const rows = await listTransactions(criteria);
            downloadCsv(
                `ctrlpay-transactions-${dayjs().format('YYYYMMDD')}.csv`,
                CSV_HEADERS,
                rows.map(toCsvRow)
            );
        } catch (error) {
            const message = failureMessage(error);
            if (message) dispatch(showToast({ variant: 'error', description: message }));
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <TabHeader
                title="Transactions"
                description="Every spend and load on the wallet."
                actions={
                    <Button
                        icon={<DownloadOutlined />}
                        onClick={handleExport}
                        loading={isExporting}
                        disabled={!data?.total}
                        className="font-medium"
                    >
                        Export CSV
                    </Button>
                }
            />

            <TransactionFilters
                values={filters}
                methodOptions={methods.data}
                isLoadingMethods={methods.isLoading}
                onChange={updateFilters}
                onClear={() => {
                    setFilters(EMPTY_TRANSACTION_FILTERS);
                    setPage(1);
                }}
            />

            <TransactionsTable
                page={data}
                isLoading={isLoading}
                currentPage={page}
                onPageChange={setPage}
                onView={setViewing}
                onRetry={retry}
            />

            <TransactionDetailDrawer transaction={viewing} onClose={() => setViewing(null)} />
        </div>
    );
};

export default TransactionsTab;
