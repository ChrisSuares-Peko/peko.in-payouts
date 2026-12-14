import { Button, Typography } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';

import { TransactionPage, WalletTransaction } from '../../types';
import { TRANSACTIONS_PAGE_SIZE } from '../../utils/constants';
import { formatInr } from '../../utils/format';
import LoadFailed from '../common/LoadFailed';
import { AmountCell, CounterpartyCell, DateTimeCell, StatusCell } from '../common/TransactionCells';

const { Text } = Typography;

interface TransactionsTableProps {
    page: TransactionPage | null;
    isLoading: boolean;
    currentPage: number;
    onPageChange: (page: number) => void;
    onView: (transaction: WalletTransaction) => void;
    onRetry: () => void;
}

const TransactionsTable = ({
    page,
    isLoading,
    currentPage,
    onPageChange,
    onView,
    onRetry,
}: TransactionsTableProps) => {
    const columns: GenericColumns<WalletTransaction> = [
        {
            title: 'Date',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 130,
            render: (createdAt: string) => <DateTimeCell iso={createdAt} />,
        },
        {
            title: 'Transaction ID',
            dataIndex: 'reference',
            key: 'reference',
            width: 210,
        },
        {
            title: 'UPI RRN',
            dataIndex: 'upiRrn',
            key: 'upiRrn',
            width: 150,
        },
        {
            title: 'Paid to / from',
            dataIndex: 'counterpartyName',
            key: 'counterpartyName',
            width: 250,
            render: (_: string, txn: WalletTransaction) => (
                <div className="w-[13.5rem]">
                    <CounterpartyCell name={txn.counterpartyName} vpa={txn.counterpartyVpa} />
                </div>
            ),
        },
        {
            title: 'Amount',
            dataIndex: 'amount',
            key: 'amount',
            width: 140,
            render: (_: number, txn: WalletTransaction) => <AmountCell txn={txn} />,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 120,
            render: (_: string, txn: WalletTransaction) => <StatusCell txn={txn} />,
        },
        {
            title: 'Method',
            dataIndex: 'methodLabel',
            key: 'methodLabel',
            width: 150,
            render: (methodLabel: string) => methodLabel || '—',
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
        {
            title: 'Actions',
            dataIndex: 'id',
            key: 'actions',
            width: 90,
            fixed: 'right',
            neverFold: true,
            render: (_: string, txn: WalletTransaction) => (
                <Button
                    type="link"
                    size="small"
                    className="!px-0 font-medium !text-textLightRed"
                    onClick={() => onView(txn)}
                >
                    View
                </Button>
            ),
        },
    ];

    return (
        <div className="overflow-x-auto">
            <GenericTable
                columns={columns}
                dataSource={page?.rows ?? []}
                loading={isLoading}
                rowKey="id"
                scroll={{ x: 'max-content' }}
                tableLayout="auto"
                locale={{
                    emptyText:
                        !isLoading && !page ? (
                            <LoadFailed
                                message="We could not load your transactions."
                                onRetry={onRetry}
                            />
                        ) : (
                            'No transactions match these filters'
                        ),
                }}
                pagination={{
                    current: currentPage,
                    pageSize: TRANSACTIONS_PAGE_SIZE,
                    total: page?.total ?? 0,
                    onChange: onPageChange,
                }}
            />
        </div>
    );
};

export default TransactionsTable;
