import { Button, Tag, Typography } from 'antd';

import { GenericColumns } from '@components/atomic/GenericTable';

import { PostpaidBill } from '../../types';
import { TAG_CLASS, TONE_CLASSES, formatDate, formatMoney } from '../../utils/applicationMeta';
import { billStatusMeta, shortPeriodLabel } from '../../utils/billMeta';
import { monthLabel } from '../../utils/walletMeta';

const { Text } = Typography;

type ColumnOptions = {
    onOpen: (bill: PostpaidBill) => void;
    onStatement: (bill: PostpaidBill) => void;
};

const buildBillColumns = ({ onOpen, onStatement }: ColumnOptions): GenericColumns<PostpaidBill> => [
    {
        title: 'Bill',
        dataIndex: 'billMonth',
        key: 'billMonth',
        width: 150,
        neverFold: true,
        render: (billMonth: string) => (
            <Text className="font-medium text-textHeadings">{monthLabel(billMonth)}</Text>
        ),
    },
    {
        title: 'Period',
        dataIndex: 'periodStart',
        key: 'period',
        width: 220,
        render: (_: unknown, bill: PostpaidBill) => (
            <Text className="text-sm">{shortPeriodLabel(bill)}</Text>
        ),
    },
    {
        title: 'Amount',
        dataIndex: 'totalAmount',
        key: 'totalAmount',
        width: 140,
        align: 'right',
        neverFold: true,
        render: (value: string | number) => (
            <Text className="text-sm font-medium text-textHeadings">{formatMoney(value)}</Text>
        ),
    },
    {
        title: 'Due date',
        dataIndex: 'dueDate',
        key: 'dueDate',
        width: 130,
        render: (value: string) => <Text className="text-sm">{formatDate(value)}</Text>,
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 130,
        render: (_: unknown, bill: PostpaidBill) => {
            const meta = billStatusMeta(bill);
            return <Tag className={`${TAG_CLASS} ${TONE_CLASSES[meta.tone]}`}>{meta.label}</Tag>;
        },
    },
    {
        title: 'Statement',
        dataIndex: 'billMonth',
        key: 'statement',
        width: 150,
        render: (_: unknown, bill: PostpaidBill) => (
            <Button size="small" type="link" className="px-0" onClick={() => onStatement(bill)}>
                View statement
            </Button>
        ),
    },
    {
        title: 'Actions',
        dataIndex: 'id',
        key: 'actions',
        width: 120,
        neverFold: true,
        render: (_: unknown, bill: PostpaidBill) => (
            <Button size="small" onClick={() => onOpen(bill)}>
                View bill
            </Button>
        ),
    },
];

export default buildBillColumns;
