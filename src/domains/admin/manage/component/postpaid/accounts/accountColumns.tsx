import { Button, Flex, Progress, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { GenericColumns } from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import whitelabel from '@src/whitelabel';

import {
    ACCOUNT_STATUS_META,
    USAGE_WARNING_PERCENT,
    accountDetailPath,
    accountStatusNote,
    billMonthLabel,
    corporateSubLine,
    currentBillMeta,
    // paysByLabel,
    usagePercent,
} from './statusMeta';
import {
    AccountCorporate,
    AccountCurrentBill,
    PostpaidAccountRow,
    PostpaidAccountStatus,
} from '../../../types/postpaid/accounts';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';

const { Text } = Typography;

const WARNING_BAR = '#AD4E00';

type ColumnOptions = {
    onOpen: (row: PostpaidAccountRow) => void;
};

const buildAccountColumns = ({ onOpen }: ColumnOptions): GenericColumns<PostpaidAccountRow> => [
    {
        title: 'Corporate',
        dataIndex: 'corporate',
        key: 'corporate',
        width: 260,
        neverFold: true,
        render: (corporate: AccountCorporate | null, row: PostpaidAccountRow) => (
            <Flex vertical gap={0} className="min-w-0">
                <Link
                    to={accountDetailPath(row.id)}
                    className="truncate text-sm font-medium text-textHeadings hover:text-brandColor"
                >
                    {corporateLabel(corporate, row.corporateId)}
                </Link>
                <Text className="text-xs text-textBody">{corporateSubLine(corporate, row)}</Text>
            </Flex>
        ),
    },
    {
        title: 'Limit',
        dataIndex: 'creditLimit',
        key: 'creditLimit',
        width: 150,
        align: 'right',
        render: (value: string | number) => (
            <Text className="text-sm font-medium text-textHeadings">{formatMoney(value)}</Text>
        ),
    },
    {
        title: 'Usage',
        dataIndex: 'usedAmount',
        key: 'usage',
        width: 200,
        render: (value: string | number, row: PostpaidAccountRow) => {
            const percent = usagePercent(row);
            return (
                <Flex vertical gap={2}>
                    <Text className="text-sm text-textBody">
                        {formatMoney(value)} used · {percent}%
                    </Text>
                    <Progress
                        percent={percent}
                        showInfo={false}
                        size="small"
                        strokeColor={
                            percent > USAGE_WARNING_PERCENT
                                ? WARNING_BAR
                                : whitelabel.colors.primary
                        }
                    />
                </Flex>
            );
        },
    },
    {
        title: 'Available',
        dataIndex: 'available',
        key: 'available',
        width: 150,
        align: 'right',
        neverFold: true,
        render: (value: string | number) => (
            <Text className="text-sm font-medium text-textHeadings">{formatMoney(value)}</Text>
        ),
    },
    {
        title: 'Current bill',
        dataIndex: 'currentBill',
        key: 'currentBill',
        width: 200,
        render: (bill: AccountCurrentBill | null) => {
            if (!bill) return <Text className="text-sm text-muted">– No bills yet</Text>;
            const meta = currentBillMeta(bill);
            return (
                <Flex align="center" gap={6} wrap>
                    <Text className="text-sm text-textHeadings">
                        {billMonthLabel(bill.billMonth)}
                    </Text>
                    <StatusTag tone={meta.tone} label={meta.label} />
                </Flex>
            );
        },
    },
    // Autopay is not offered for now; every account pays by bank transfer.
    // {
    //     title: 'Pays by',
    //     dataIndex: 'paymentMethod',
    //     key: 'paymentMethod',
    //     width: 190,
    //     render: (_: unknown, row: PostpaidAccountRow) => (
    //         <Text className="text-sm">{paysByLabel(row)}</Text>
    //     ),
    // },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 170,
        render: (status: PostpaidAccountStatus, row: PostpaidAccountRow) => {
            const meta = ACCOUNT_STATUS_META[status];
            const note = accountStatusNote(row);
            return (
                <Flex vertical gap={2} align="start">
                    <StatusTag tone={meta.tone} label={meta.label} />
                    {note && <Text className="text-xs text-textBody">{note}</Text>}
                </Flex>
            );
        },
    },
    {
        title: 'Action',
        dataIndex: 'id',
        key: 'action',
        width: 100,
        neverFold: true,
        render: (_: string, row: PostpaidAccountRow) => (
            <Button size="small" onClick={() => onOpen(row)}>
                Open
            </Button>
        ),
    },
];

export default buildAccountColumns;
