import { useMemo, useState } from 'react';

import { Button, Empty, Flex, Pagination } from 'antd';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { SectionCard } from '@components/molecular/postpaidUi';

import buildTransactionColumns from './transactionColumns';
import TransactionsToolbar, { TransactionFilters } from './TransactionsToolbar';
import usePostpaidTransactions from '../../hooks/usePostpaidTransactions';
import { PostpaidWallet } from '../../types';

type TransactionsCardProps = {
    wallet: PostpaidWallet;
    viewAllPath?: string;
};

const PAGE_SIZE = 10;

const initialFilters: TransactionFilters = { service: '', from: '', to: '', q: '' };

const TransactionsCard = ({ wallet, viewAllPath }: TransactionsCardProps) => {
    const navigate = useNavigate();
    const [filters, setFilters] = useState(initialFilters);
    const [page, setPage] = useState(1);
    const { rows, count, isLoading } = usePostpaidTransactions({
        ...filters,
        page,
        itemsPerPage: PAGE_SIZE,
    });
    const columns = useMemo(() => buildTransactionColumns(), []);

    return (
        <SectionCard
            title="Transactions"
            extra={
                viewAllPath ? (
                    <Button type="link" className="px-0" onClick={() => navigate(viewAllPath)}>
                        View all
                    </Button>
                ) : undefined
            }
        >
            <TransactionsToolbar
                services={wallet.eligibleServices}
                value={filters}
                onChange={next => {
                    setFilters(prev => ({ ...prev, ...next }));
                    setPage(1);
                }}
            />
            <GenericTable
                columns={columns}
                dataSource={rows}
                loading={isLoading}
                rowKey="id"
                locale={{
                    emptyText: (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="No transactions yet. Pay with Peko Postpaid at checkout and they show up here."
                        />
                    ),
                }}
            />
            {count > PAGE_SIZE && (
                <Flex justify="end">
                    <Pagination
                        current={page}
                        pageSize={PAGE_SIZE}
                        total={count}
                        showSizeChanger={false}
                        onChange={setPage}
                    />
                </Flex>
            )}
        </SectionCard>
    );
};

export default TransactionsCard;
