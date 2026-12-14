import React from 'react';

import { Alert, Button, Flex, Table, TableColumnsType, Typography } from 'antd';

import { BulkRevisionPreviewResponse, BulkRevisionPreviewRow } from '../../api/reviseCtc';
import { formatRupees, pluralize } from '../../utils/reviseCtc/reviseCtc';

const { Text, Title } = Typography;

const MUTED = '#667085';
const PAGE_SIZES = ['10', '20', '30', '50'];

export const IncreaseText = ({ amount }: { amount: number | null | undefined }) => {
    if (amount == null) return <Text>—</Text>;
    const color = amount < 0 ? '#DC2626' : '#05A357';
    return (
        <Text style={{ color, fontWeight: 600 }}>
            {amount > 0 ? '+' : ''}
            {formatRupees(amount)}
        </Text>
    );
};

interface ReviewStepProps {
    preview: BulkRevisionPreviewResponse;
    heading: string;
    applying: boolean;
    onBack: () => void;
    onApply: () => void;
}

const ReviewStep = ({ preview, heading, applying, onBack, onApply }: ReviewStepProps) => {
    const { summary } = preview;

    const columns: TableColumnsType<BulkRevisionPreviewRow> = [
        {
            key: 'employee',
            title: 'Employee',
            render: (_, row) => (
                <Flex vertical>
                    <Text className="font-medium" style={{ color: row.included ? undefined : '#98A2B3' }}>
                        {row.name}
                    </Text>
                    {row.employeeCode && (
                        <Text className="text-xs" style={{ color: MUTED }}>
                            {row.employeeCode}
                        </Text>
                    )}
                </Flex>
            ),
        },
        {
            key: 'current',
            title: 'Current CTC',
            align: 'right',
            render: (_, row) => (row.currentAnnualCTC != null ? formatRupees(row.currentAnnualCTC) : '—'),
        },
        {
            key: 'increase',
            title: 'Increase',
            align: 'right',
            render: (_, row) => (row.included ? <IncreaseText amount={row.increase} /> : '—'),
        },
        {
            key: 'new',
            title: 'New CTC',
            align: 'right',
            render: (_, row) => (
                <Text className="font-medium" style={{ color: row.included ? undefined : '#98A2B3' }}>
                    {formatRupees(row.newAnnualCTC)}
                </Text>
            ),
        },
        {
            key: 'gross',
            title: 'New gross a month',
            align: 'right',
            render: (_, row) => (row.included && row.grossMonthly != null ? formatRupees(row.grossMonthly) : '—'),
        },
        {
            key: 'takeHome',
            title: 'Take-home a month before tax',
            align: 'right',
            render: (_, row) =>
                row.included && row.netTakeHomeMonthly != null ? formatRupees(row.netTakeHomeMonthly) : '—',
        },
        {
            key: 'notes',
            title: 'Notes',
            width: 320,
            render: (_, row) => (
                <Flex vertical gap={4}>
                    {!row.included && (
                        <Text className="text-xs" style={{ color: '#DC2626' }}>
                            Left out: {row.excludedReason}
                        </Text>
                    )}
                    {row.notes.map(note => (
                        <Text
                            key={note.text}
                            className="text-xs"
                            style={{ color: note.type === 'WARNING' ? '#B45309' : '#475467' }}
                        >
                            {note.text}
                        </Text>
                    ))}
                    {row.included && row.notes.length === 0 && (
                        <Text className="text-xs" style={{ color: '#98A2B3' }}>
                            —
                        </Text>
                    )}
                </Flex>
            ),
        },
    ];

    return (
        <Flex vertical gap={16}>
            <Title level={4} className="m-0">
                {heading}
            </Title>
            <Text style={{ color: MUTED }}>Reason: {preview.reason}</Text>

            {summary.excludedCount > 0 && (
                <Alert
                    type="warning"
                    showIcon
                    message={`${pluralize(summary.excludedCount, 'employee')} can't be revised and ${
                        summary.excludedCount === 1 ? 'is' : 'are'
                    } left out — the reason is in Notes. ${pluralize(summary.includedCount, 'employee')} will be revised.`}
                />
            )}
            {summary.arrearsCount > 0 && (
                <Alert
                    type="info"
                    showIcon
                    message={`${pluralize(summary.arrearsCount, 'employee')} will get arrears of ${formatRupees(
                        summary.totalArrears
                    )} in all for months already paid, with their next salary.`}
                />
            )}

            <Table<BulkRevisionPreviewRow>
                rowKey="employeeId"
                columns={columns}
                dataSource={preview.rows}
                scroll={{ x: 1100 }}
                pagination={{ defaultPageSize: 10, pageSizeOptions: PAGE_SIZES, showSizeChanger: true }}
            />

            <Flex justify="space-between" gap={12}>
                <Button onClick={onBack} disabled={applying}>
                    Back
                </Button>
                <Button
                    type="primary"
                    danger
                    disabled={summary.includedCount === 0}
                    loading={applying}
                    onClick={onApply}
                >
                    Revise {summary.includedCount} {summary.includedCount === 1 ? 'CTC' : 'CTCs'}
                </Button>
            </Flex>
        </Flex>
    );
};

export default ReviewStep;
