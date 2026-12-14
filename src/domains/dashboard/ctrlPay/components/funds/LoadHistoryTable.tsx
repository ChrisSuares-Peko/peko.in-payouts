import { useCallback, useMemo, useState } from 'react';

import { Typography } from 'antd';
import { ColumnsType } from 'antd/lib/table';

import GenericTable from '@components/atomic/GenericTable';

import { getTransactions } from '../../api/ctrlPayApi';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { TransactionQuery, WalletTransaction } from '../../types';
import { TRANSACTIONS_PAGE_SIZE } from '../../utils/constants';
import { formatInr } from '../../utils/format';
import LoadFailed from '../common/LoadFailed';
import { AmountCell, CounterpartyCell, DateTimeCell, StatusCell } from '../common/TransactionCells';

const { Text } = Typography;

const COLUMNS: ColumnsType<WalletTransaction> = [
    {
        title: 'Date',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 130,
        render: (createdAt: string) => <DateTimeCell iso={createdAt} />,
    },
    {
        title: 'Method',
        dataIndex: 'methodLabel',
        key: 'methodLabel',
        width: 130,
    },
    {
        title: 'From',
        dataIndex: 'counterpartyName',
        key: 'counterpartyName',
        width: 260,
        render: (_: string, txn: WalletTransaction) => (
            <CounterpartyCell name={txn.counterpartyName} vpa={txn.counterpartyVpa} />
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 120,
        render: (_: string, txn: WalletTransaction) => <StatusCell txn={txn} />,
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        width: 140,
        render: (_: number, txn: WalletTransaction) => <AmountCell txn={txn} />,
    },
    {
        title: 'UPI RRN',
        dataIndex: 'upiRrn',
        key: 'upiRrn',
        width: 150,
    },
    {
        title: 'Transaction ID',
        dataIndex: 'reference',
        key: 'reference',
        width: 190,
    },
    {
        title: 'Balance after',
        dataIndex: 'balanceAfter',
        key: 'balanceAfter',
        width: 150,
        render: (balanceAfter: number | null) => (
            <Text className="whitespace-nowrap text-sm">
                {balanceAfter === null ? '—' : formatInr(balanceAfter)}
            </Text>
        ),
    },
];

const LoadHistoryTable = () => {
    const [page, setPage] = useState(1);
    const query = useMemo<TransactionQuery>(
        () => ({ kind: 'Load', page, pageSize: TRANSACTIONS_PAGE_SIZE }),
        [page]
    );
    const fetchLoads = useCallback(() => getTransactions(query), [query]);
    const { data, isLoading, retry } = useCtrlPayResource(fetchLoads);

    return (
        <div className="overflow-x-auto">
            <GenericTable
                columns={COLUMNS}
                dataSource={data?.rows ?? []}
                loading={isLoading}
                rowKey="id"
                locale={{
                    emptyText:
                        !isLoading && !data ? (
                            <LoadFailed
                                message="We could not load your load history."
                                onRetry={retry}
                            />
                        ) : (
                            'No loads yet'
                        ),
                }}
                pagination={{
                    current: page,
                    pageSize: TRANSACTIONS_PAGE_SIZE,
                    total: data?.total ?? 0,
                    onChange: setPage,
                }}
            />
        </div>
    );
};

export default LoadHistoryTable;
