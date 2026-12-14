import { Button, Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { GenericColumns } from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDateTime } from '@utils/dateFormat';

import {
    // PAYMENT_METHOD_LABELS,
    amountNote,
    billMonthLabel,
    billNote,
    paymentStatusMeta,
} from './statusMeta';
import { PaymentBillSummary, PostpaidPaymentRow } from '../../../types/postpaid/payments';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';
import { accountDetailPath, billStatusMeta } from '../accounts/statusMeta';

const { Text } = Typography;

type ColumnOptions = {
    openingId: string | null;
    onOpenProof: (row: PostpaidPaymentRow) => void;
    onVerify: (row: PostpaidPaymentRow) => void;
    onReverse: (row: PostpaidPaymentRow) => void;
};

const buildPaymentColumns = ({
    openingId,
    onOpenProof,
    onVerify,
    onReverse,
}: ColumnOptions): GenericColumns<PostpaidPaymentRow> => [
    {
        title: 'Corporate',
        dataIndex: 'corporateName',
        key: 'corporate',
        width: 240,
        neverFold: true,
        render: (corporateName: string | null, row: PostpaidPaymentRow) => (
            <Flex vertical gap={0} className="min-w-0">
                <Link
                    to={accountDetailPath(row.creditAccountId)}
                    className="truncate text-sm font-medium text-textHeadings hover:text-brandColor"
                >
                    {corporateName || corporateLabel(row.corporate, row.corporateId)}
                </Link>
                {/* <Text className="text-xs text-textBody">{PAYMENT_METHOD_LABELS[row.method]}</Text> */}
            </Flex>
        ),
    },
    {
        title: 'Bill',
        dataIndex: 'bill',
        key: 'bill',
        width: 220,
        render: (bill: PaymentBillSummary | null) => {
            const meta = billStatusMeta(bill);
            return (
                <Flex vertical gap={4} align="start">
                    <Flex align="center" gap={6} wrap>
                        <Text className="text-sm font-medium text-textHeadings">
                            {bill ? `${billMonthLabel(bill.billMonth)} bill` : 'Unbilled'}
                        </Text>
                        <StatusTag tone={meta.tone} label={meta.label} />
                    </Flex>
                    <Text className="text-xs text-textBody">{billNote(bill)}</Text>
                </Flex>
            );
        },
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        width: 190,
        align: 'right',
        neverFold: true,
        render: (amount: string | number, row: PostpaidPaymentRow) => (
            <Flex vertical gap={0} align="end">
                <Text className="text-sm font-medium text-textHeadings">{formatMoney(amount)}</Text>
                <Text className="text-xs text-textBody">{amountNote(row)}</Text>
            </Flex>
        ),
    },
    {
        title: 'Reference (UTR)',
        dataIndex: 'reference',
        key: 'reference',
        width: 200,
        render: (reference: string | null, row: PostpaidPaymentRow) => (
            <Flex vertical gap={0}>
                <Text className="text-sm text-textHeadings">
                    {reference || `Payment #${row.id}`}
                </Text>
                {row.status !== 'initiated' && (
                    <StatusTag
                        tone={paymentStatusMeta(row).tone}
                        label={paymentStatusMeta(row).label}
                        className="w-fit"
                    />
                )}
            </Flex>
        ),
    },
    {
        title: 'Submitted',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 170,
        render: (value: string, row: PostpaidPaymentRow) => (
            <Flex vertical gap={2} align="start">
                <Text className="text-sm">{formatShortDateTime(value)}</Text>
                {row.failureReason && (
                    <Text className="text-xs text-textBody">{row.failureReason}</Text>
                )}
                {row.overSla && <StatusTag tone="warning" label="Over SLA" />}
                {row.pendingApprovalId && <StatusTag tone="info" label="Second admin" />}
            </Flex>
        ),
    },
    {
        title: 'Proof',
        dataIndex: 'hasProof',
        key: 'proof',
        width: 100,
        render: (hasProof: boolean, row: PostpaidPaymentRow) =>
            hasProof ? (
                <Button
                    type="link"
                    size="small"
                    className="h-auto p-0"
                    loading={openingId === row.id}
                    onClick={() => onOpenProof(row)}
                >
                    Proof
                </Button>
            ) : (
                <Text className="text-sm text-muted">–</Text>
            ),
    },
    {
        title: 'Action',
        dataIndex: 'id',
        key: 'action',
        width: 110,
        neverFold: true,
        render: (_: string, row: PostpaidPaymentRow) => {
            if (row.method !== 'bankTransfer') return null;
            if (row.status === 'initiated') {
                return row.pendingApprovalId ? (
                    <Button size="small" onClick={() => onVerify(row)}>
                        Open
                    </Button>
                ) : (
                    <Button size="small" type="primary" onClick={() => onVerify(row)}>
                        Verify
                    </Button>
                );
            }
            if (row.status === 'success' && !row.pendingApprovalId) {
                return (
                    <Button size="small" onClick={() => onReverse(row)}>
                        Reverse
                    </Button>
                );
            }
            return null;
        },
    },
];

export default buildPaymentColumns;
