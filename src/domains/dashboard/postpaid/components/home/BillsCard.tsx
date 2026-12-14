import { useMemo, useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Input, Pagination, Select } from 'antd';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { SectionCard } from '@components/molecular/postpaidUi';

import buildBillColumns from './billColumns';
import useIsAccountOwner from '../../hooks/useIsAccountOwner';
import usePostpaidBills from '../../hooks/usePostpaidBills';
import { PostpaidWallet } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { billPath, currentBillPath, statementPath, yearOptions } from '../../utils/billMeta';
import { toPaise } from '../../utils/walletMeta';
import Note from '../common/Note';

type BillsCardProps = {
    wallet: PostpaidWallet;
    title?: string;
    viewAllPath?: string;
};

const PAGE_SIZE = 10;

const BillsCard = ({ wallet, title = 'Monthly statements', viewAllPath }: BillsCardProps) => {
    const navigate = useNavigate();
    const owner = useIsAccountOwner();
    const [year, setYear] = useState('');
    const [q, setQ] = useState('');
    const [page, setPage] = useState(1);
    const { rows, count, totalDue, isLoading } = usePostpaidBills({
        year,
        q,
        page,
        itemsPerPage: PAGE_SIZE,
    });
    const years = useMemo(() => yearOptions(wallet.activatedAt), [wallet.activatedAt]);
    const columns = useMemo(
        () =>
            buildBillColumns({
                onOpen: bill => navigate(billPath(bill.billMonth)),
                onStatement: bill => navigate(statementPath(bill.billMonth)),
            }),
        [navigate]
    );

    return (
        <SectionCard
            title={title}
            extra={
                viewAllPath ? (
                    <Button type="link" className="px-0" onClick={() => navigate(viewAllPath)}>
                        View all
                    </Button>
                ) : undefined
            }
        >
            {toPaise(totalDue) > 0 && (
                <Note
                    tone="warning"
                    message={`Total due ${formatMoney(totalDue)} across your unpaid bills.`}
                    action={
                        owner ? (
                            <Button
                                size="small"
                                type="primary"
                                onClick={() => navigate(currentBillPath())}
                            >
                                Pay now
                            </Button>
                        ) : undefined
                    }
                />
            )}
            <Flex gap={8} wrap align="center">
                <Select
                    aria-label="Filter by year"
                    options={years}
                    value={year}
                    onChange={value => {
                        setYear(value);
                        setPage(1);
                    }}
                    className="w-full sm:w-[120px]"
                />
                <Input
                    aria-label="Search statements"
                    placeholder="Search statements"
                    prefix={<SearchOutlined className="text-inkMuted" />}
                    allowClear
                    onChange={event => {
                        setQ(event.target.value.trim());
                        setPage(1);
                    }}
                    className="w-full sm:w-[240px]"
                />
            </Flex>
            <GenericTable
                columns={columns}
                dataSource={rows}
                loading={isLoading}
                rowKey="billMonth"
                locale={{
                    emptyText: (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={`No bills yet. The first bill is issued on ${formatDate(wallet.nextBillOn)}.`}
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

export default BillsCard;
