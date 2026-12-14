import React from 'react';

import { Button, Card, Flex, Segmented, Typography } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';

import { LeaveStatusTag } from './LeaveOverviewCards';
import { MY_REQUEST_FILTERS, durationCellText, fullDate } from './leaveText';
import { MyRequestRow, MyRequestsFilter, MyRequestsPage } from '../../types';

const { Text } = Typography;

// ESS → Leave → My requests, as in the prototype: a status filter with counts, and a table of
// everything the employee asked for — leave, loss of pay, and requests to cancel or change
// approved leave. A row (or View) opens the request drawer.

type Props = {
    data: MyRequestsPage;
    loading: boolean;
    filter: MyRequestsFilter;
    onFilter: (filter: MyRequestsFilter) => void;
    page: number;
    pageSize: number;
    onPage: (page: number) => void;
    onOpen: (row: MyRequestRow) => void;
};

const MyRequestsTab = ({
    data,
    loading,
    filter,
    onFilter,
    page,
    pageSize,
    onPage,
    onOpen,
}: Props) => {
    const columns: GenericColumns<MyRequestRow> = [
        {
            title: 'Leave type',
            dataIndex: 'typeName',
            key: 'typeName',
            neverFold: true,
            render: (typeName: string) => (
                <Text className="whitespace-nowrap font-medium">{typeName}</Text>
            ),
        },
        {
            title: 'Start date',
            dataIndex: 'start',
            key: 'start',
            width: 140,
            render: (start: string) => <Text className="whitespace-nowrap">{fullDate(start)}</Text>,
        },
        {
            title: 'End date',
            dataIndex: 'end',
            key: 'end',
            width: 140,
            render: (end: string) => <Text className="whitespace-nowrap">{fullDate(end)}</Text>,
        },
        {
            title: 'Duration',
            dataIndex: 'days',
            key: 'days',
            width: 220,
            render: (days: number, row: MyRequestRow) => (
                <Text className="whitespace-nowrap">
                    {durationCellText(
                        days,
                        row.halfDaySelection,
                        fullDate(row.start) !== fullDate(row.end)
                    )}
                </Text>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 200,
            render: (status: MyRequestRow['status'], row: MyRequestRow) => (
                <Flex vertical gap={4} align="start">
                    <LeaveStatusTag status={status} waitingFor={row.waitingFor} />
                    {row.openChange && (
                        <Text type="warning" className="text-xs">
                            {row.openChange === 'CANCEL'
                                ? 'Cancellation requested'
                                : 'Change requested'}
                        </Text>
                    )}
                </Flex>
            ),
        },
        {
            title: 'Action',
            dataIndex: 'id',
            key: 'action',
            width: 90,
            neverFold: true,
            render: (_: string, row: MyRequestRow) => (
                <Button
                    type="link"
                    size="small"
                    className="!px-0"
                    onClick={event => {
                        event.stopPropagation();
                        onOpen(row);
                    }}
                >
                    View
                </Button>
            ),
        },
    ];

    const filterOptions = MY_REQUEST_FILTERS.map(option => ({
        value: option.value,
        label: `${option.label} (${data.counts[option.value] ?? 0})`,
    }));
    const emptyText =
        data.counts.all === 0
            ? 'Nothing here yet. Use Apply for leave to raise one.'
            : 'Nothing matches this filter.';

    return (
        <Flex vertical gap={12} className="min-w-0">
            <div className="max-w-full overflow-x-auto">
                <Segmented
                    options={filterOptions}
                    value={filter}
                    onChange={value => onFilter(value as MyRequestsFilter)}
                    aria-label="Request status"
                />
            </div>
            <Card className="shadow-sm" styles={{ body: { padding: 0 } }}>
                <GenericTable
                    columns={columns}
                    dataSource={data.records.map(row => ({ ...row, key: `${row.kind}:${row.id}` }))}
                    loading={loading}
                    locale={{ emptyText }}
                    onRow={(row: MyRequestRow) => ({
                        onClick: () => onOpen(row),
                        className: 'cursor-pointer',
                    })}
                    pagination={{
                        current: page,
                        pageSize,
                        total: data.total,
                        hideOnSinglePage: true,
                        onChange: onPage,
                    }}
                />
            </Card>
        </Flex>
    );
};

export default MyRequestsTab;
