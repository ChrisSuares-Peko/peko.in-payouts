import React from 'react';

import { CheckCircleFilled } from '@ant-design/icons';
import { Alert, Button, Flex, Table, TableColumnsType, Typography } from 'antd';
import dayjs from 'dayjs';

import { IncreaseText } from './ReviewStep';
import { BulkRevisionApplyResponse, BulkRevisionApplyRow, RevisionArrears } from '../../api/reviseCtc';
import { formatRevisionDate, formatRupees, pluralize } from '../../utils/reviseCtc/reviseCtc';

const { Text, Title } = Typography;

const MUTED = '#667085';
const PAGE_SIZES = ['10', '20', '30', '50'];

const arrearsLine = (arrears: RevisionArrears) =>
    `Arrears of ${formatRupees(arrears.amount)} for ${pluralize(arrears.months, 'month')} already paid, with the ${dayjs()
        .year(arrears.payoutYear)
        .month(arrears.payoutMonth - 1)
        .format('MMM YYYY')} salary.`;

interface DoneStepProps {
    result: BulkRevisionApplyResponse;
    onBackToEmployees: () => void;
    onReviseMore: () => void;
}

const DoneStep = ({ result, onBackToEmployees, onReviseMore }: DoneStepProps) => {
    const { summary } = result;
    const dateLabel = formatRevisionDate(result.effectiveDate);

    const columns: TableColumnsType<BulkRevisionApplyRow> = [
        {
            key: 'employee',
            title: 'Employee',
            render: (_, row) => (
                <Flex vertical>
                    <Text className="font-medium">{row.name}</Text>
                    {row.employeeCode && (
                        <Text className="text-xs" style={{ color: MUTED }}>
                            {row.employeeCode}
                        </Text>
                    )}
                    {row.arrears && (
                        <Text className="text-xs" style={{ color: '#475467' }}>
                            {arrearsLine(row.arrears)}
                        </Text>
                    )}
                </Flex>
            ),
        },
        {
            key: 'old',
            title: 'Old CTC',
            align: 'right',
            render: (_, row) => (row.previousAnnualCTC != null ? formatRupees(row.previousAnnualCTC) : '—'),
        },
        {
            key: 'new',
            title: 'New CTC',
            align: 'right',
            render: (_, row) => <Text className="font-medium">{formatRupees(row.newAnnualCTC)}</Text>,
        },
        {
            key: 'increase',
            title: 'Increase',
            align: 'right',
            render: (_, row) => <IncreaseText amount={row.increase} />,
        },
    ];

    return (
        <Flex vertical gap={16}>
            {summary.revisedCount > 0 ? (
                <Flex vertical gap={6}>
                    <Flex align="center" gap={10}>
                        <CheckCircleFilled style={{ color: '#05A357', fontSize: 28 }} />
                        <Title level={4} className="m-0">
                            CTC revised for {pluralize(summary.revisedCount, 'employee')} from {dateLabel}
                        </Title>
                    </Flex>
                    <Text style={{ color: MUTED }}>Reason: {result.reason}</Text>
                    {summary.arrearsCount > 0 && (
                        <Text style={{ color: MUTED }}>
                            {pluralize(summary.arrearsCount, 'employee')} will get arrears of{' '}
                            {formatRupees(summary.totalArrears)} in all for months already paid, with their next
                            salary.
                        </Text>
                    )}
                    <Text style={{ color: MUTED }}>
                        Each profile shows the revision in Revision History, where it can be undone.
                    </Text>
                </Flex>
            ) : (
                <Title level={4} className="m-0">
                    No CTC was revised
                </Title>
            )}

            {result.failed.length > 0 && (
                <Alert
                    type="error"
                    showIcon
                    message={`${pluralize(result.failed.length, 'employee')} could not be revised`}
                    description={
                        <Flex vertical gap={4}>
                            {result.failed.map(row => (
                                <Text key={row.employeeId}>
                                    <Text strong>{row.name}</Text> — {row.error}
                                </Text>
                            ))}
                        </Flex>
                    }
                />
            )}

            {result.revised.length > 0 && (
                <Table<BulkRevisionApplyRow>
                    rowKey="employeeId"
                    columns={columns}
                    dataSource={result.revised}
                    scroll={{ x: 640 }}
                    pagination={{ defaultPageSize: 10, pageSizeOptions: PAGE_SIZES, showSizeChanger: true }}
                />
            )}

            <Flex justify="flex-end" gap={12} wrap="wrap">
                <Button danger onClick={onBackToEmployees}>
                    Back to Employees
                </Button>
                <Button type="primary" danger onClick={onReviseMore}>
                    Revise more employees
                </Button>
            </Flex>
        </Flex>
    );
};

export default DoneStep;
