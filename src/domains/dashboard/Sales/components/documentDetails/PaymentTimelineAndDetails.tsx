import { useMemo } from 'react';

import { CheckCircleOutlined } from '@ant-design/icons';
import { Button, Tag, Typography } from 'antd';

import { GetDocumentById } from '../../types/documentDetails';
import { isOverdueWithPartialPayment, OVERDUE_PARTIAL_LABEL } from '../../utils/documentStatus';
import { formatCurrencyAmount, formatDateAndTime } from '../../utils/helperFunctions';

interface Props {
    documentData: GetDocumentById | null;
    documentLabel?: string;
    onMarkCompleted?: () => void;
    isMarkingComplete?: boolean;
    isLoading?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
    PAID: 'green',
    PARTIAL: 'blue',
    PENDING: 'gold',
    OVERDUE: 'red',
    CANCELLED: 'default',
    REJECTED: 'red',
    APPROVED: 'cyan',
    ACCEPTED: 'cyan',
    COMPLETED: 'green',
    CONVERTED: 'green',
};

const Row = ({
    label,
    value,
    isBadge,
    badgeLabel,
    isEven,
}: {
    label: string;
    value?: string;
    isBadge?: boolean;
    badgeLabel?: string;
    isEven: boolean;
}) => (
    <div
        style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 16px',
            background: isEven ? '#f4f5f7' : '#ffffff',
        }}
    >
        <Typography.Text style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>
            {label}
        </Typography.Text>
        {isBadge && value ? (
            <Tag
                color={STATUS_COLORS[value] ?? 'gold'}
                style={{ margin: 0, borderRadius: 999, fontSize: 12, fontWeight: 500 }}
            >
                {badgeLabel ?? value.charAt(0) + value.slice(1).toLowerCase()}
            </Tag>
        ) : (
            <Typography.Text style={{ fontSize: 13, color: '#374151' }}>
                {value ?? '—'}
            </Typography.Text>
        )}
    </div>
);

const PaymentTimelineAndDetails = ({
    documentData,
    documentLabel = 'Invoice',
    onMarkCompleted,
    isMarkingComplete = false,
    isLoading = false,
}: Props) => {
    const rows = useMemo(
        () => [
            {
                label: `${documentLabel} Number`,
                // Always with its prefix (e.g. "INV2027", not "2027").
                value: documentData?.documentNumber
                    ? `${documentData.prefix ?? ''}${documentData.documentNumber}`
                    : undefined,
            },
            {
                label: 'Date & Time',
                value: formatDateAndTime(documentData?.createdAt ?? documentData?.documentDate),
            },
            { label: 'Customer Name', value: documentData?.name },
            {
                label: 'Amount',
                // As entered, in the document's own currency.
                value: documentData?.totalAmount
                    ? formatCurrencyAmount(
                          documentData.originalTotalAmount ?? documentData.totalAmount,
                          documentData.currency
                      )
                    : undefined,
            },
            {
                label: 'Status',
                value: documentData?.status,
                isBadge: true,
                badgeLabel: isOverdueWithPartialPayment(
                    documentData?.status,
                    documentData?.originalAmountPaid ?? documentData?.amountPaid
                )
                    ? OVERDUE_PARTIAL_LABEL
                    : undefined,
            },
            {
                label: documentLabel === 'Quotation' ? 'Valid Until' : 'Due Date',
                value: formatDateAndTime(documentData?.dueDate),
            },
            ...(documentData?.dateOfSupply
                ? [{ label: 'Date of Supply', value: formatDateAndTime(documentData.dateOfSupply) }]
                : []),
        ],
        [documentData, documentLabel]
    );

    if (isLoading) {
        return (
            <div style={{ background: '#fff', borderRadius: 16, padding: 16 }}>
                {[1, 2, 3, 4, 5, 6].map(i => (
                    <div
                        key={i}
                        style={{
                            height: 32,
                            background: i % 2 === 0 ? '#f4f5f7' : '#fff',
                            marginBottom: 2,
                            borderRadius: 4,
                        }}
                    />
                ))}
            </div>
        );
    }

    return (
        <div>
            <div
                style={{
                    background: '#fff',
                    borderRadius: 16,
                    overflow: 'hidden',
                    border: '1px solid #f0f0f0',
                }}
            >
                {rows.map((row, index) => (
                    <Row
                        key={row.label}
                        label={row.label}
                        value={row.value}
                        isBadge={row.isBadge}
                        badgeLabel={row.badgeLabel}
                        isEven={index % 2 === 0}
                    />
                ))}
            </div>

            {onMarkCompleted && (
                <Button
                    block
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    className="h-12 mt-4"
                    loading={isMarkingComplete}
                    onClick={onMarkCompleted}
                >
                    Mark as Completed
                </Button>
            )}
        </div>
    );
};

export default PaymentTimelineAndDetails;
