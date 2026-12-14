import { Flex, Tag, Typography } from 'antd';

import { GenericColumns } from '@components/atomic/GenericTable';

import { CreditTransaction, TransactionStatus } from '../../types';
import { TAG_CLASS, TONE_CLASSES, formatDateTime } from '../../utils/applicationMeta';
import {
    TRANSACTION_STATUS_META,
    TRANSACTION_TYPE_LABELS,
    isCredit,
    serviceLabelOf,
    shortMonthLabel,
    signedMoney,
} from '../../utils/walletMeta';

const { Text } = Typography;

const buildTransactionColumns = (): GenericColumns<CreditTransaction> => [
    {
        title: 'Date',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 170,
        neverFold: true,
        render: (value: string) => <Text className="text-sm">{formatDateTime(value)}</Text>,
    },
    {
        title: 'Service',
        dataIndex: 'service',
        key: 'service',
        width: 160,
        render: (service: string | null) => (
            <Text className="text-sm text-textHeadings">{serviceLabelOf(service)}</Text>
        ),
    },
    {
        title: 'Details',
        dataIndex: 'description',
        key: 'description',
        width: 260,
        render: (description: string | null, row: CreditTransaction) => (
            <Flex vertical gap={0}>
                <Text className="text-sm text-textHeadings">
                    {description || TRANSACTION_TYPE_LABELS[row.type]}
                </Text>
                <Text className="text-xs text-textBody">
                    {TRANSACTION_TYPE_LABELS[row.type]} · {row.referenceId}
                </Text>
            </Flex>
        ),
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        width: 140,
        align: 'right',
        neverFold: true,
        render: (_: unknown, row: CreditTransaction) => (
            <Text
                className={`text-sm font-medium ${isCredit(row) ? 'text-statusSuccessText' : 'text-textHeadings'}`}
            >
                {signedMoney(row)}
            </Text>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 130,
        render: (status: TransactionStatus) => {
            const meta = TRANSACTION_STATUS_META[status];
            return <Tag className={`${TAG_CLASS} ${TONE_CLASSES[meta.tone]}`}>{meta.label}</Tag>;
        },
    },
    {
        title: 'Bill',
        dataIndex: 'billMonth',
        key: 'billMonth',
        width: 120,
        render: (billMonth: string | null) => (
            <Text className="text-sm">{billMonth ? shortMonthLabel(billMonth) : '-'}</Text>
        ),
    },
];

export default buildTransactionColumns;
