import React, { useEffect, useState } from 'react';

import { Alert, Button, Checkbox, Empty, Flex, Segmented, Skeleton, Typography } from 'antd';

import RequestCard from './RequestCard';
import { INBOX_FOOTNOTE } from './teamText';
import { ApprovalRow, DecisionAction } from '../../types';

const { Text } = Typography;

// ESS → My team → Approvals, as in the prototype: type filter with counts, Select all +
// "Approve selected", one card per request waiting for this person. Leave covers leave, loss
// of pay, cancellations and changes (timesheets and other requests come with their modules).

type Filter = 'all' | 'leave';

type Props = {
    rows: ApprovalRow[] | null;
    failed: boolean;
    onRetry: () => void;
    onView: (row: ApprovalRow) => void;
    onDecide: (row: ApprovalRow, action: DecisionAction) => void;
    onApproveMany: (rows: ApprovalRow[]) => void;
    bulkBusy: boolean;
};

const keyOf = (row: ApprovalRow) => `${row.kind}:${row.id}`;

const ApprovalsTab = ({
    rows,
    failed,
    onRetry,
    onView,
    onDecide,
    onApproveMany,
    bulkBusy,
}: Props) => {
    const [filter, setFilter] = useState<Filter>('all');
    const [selected, setSelected] = useState<Record<string, boolean>>({});

    // Keep only selections that are still in the list after a reload.
    useEffect(() => {
        const keys = new Set((rows || []).map(keyOf));
        setSelected(current =>
            Object.fromEntries(Object.entries(current).filter(([key, on]) => on && keys.has(key)))
        );
    }, [rows]);

    if (failed && !rows) {
        return (
            <Alert
                type="error"
                message="Approvals couldn’t be loaded."
                action={
                    <Button size="small" onClick={onRetry}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!rows) {
        return (
            <Flex vertical gap={12}>
                {[0, 1, 2].map(index => (
                    <Skeleton key={index} active avatar paragraph={{ rows: 2 }} />
                ))}
            </Flex>
        );
    }

    const shown = rows; // every row is leave for now; "Leave" = all of them
    const chosen = shown.filter(row => selected[keyOf(row)]);
    const allChosen = shown.length > 0 && chosen.length === shown.length;

    return (
        <Flex vertical gap={12}>
            <div className="max-w-full self-start overflow-x-auto">
                <Segmented
                    value={filter}
                    onChange={value => {
                        setFilter(value as Filter);
                        setSelected({});
                    }}
                    options={[
                        { value: 'all', label: `All (${rows.length})` },
                        { value: 'leave', label: `Leave (${rows.length})` },
                    ]}
                    aria-label="Request type"
                />
            </div>

            {shown.length > 0 && (
                <Flex
                    align="center"
                    gap={10}
                    wrap
                    className="rounded-lg border border-solid border-borderGray bg-bgGray px-3 py-2"
                >
                    <Checkbox
                        checked={allChosen}
                        indeterminate={!allChosen && chosen.length > 0}
                        onChange={event =>
                            setSelected(
                                event.target.checked
                                    ? Object.fromEntries(shown.map(row => [keyOf(row), true]))
                                    : {}
                            )
                        }
                    >
                        Select all
                    </Checkbox>
                    <span className="flex-1" />
                    <Button
                        type="primary"
                        disabled={!chosen.length}
                        loading={bulkBusy}
                        onClick={() => onApproveMany(chosen)}
                    >
                        Approve selected{chosen.length ? ` (${chosen.length})` : ''}
                    </Button>
                </Flex>
            )}

            {shown.length === 0 ? (
                <div className="rounded-lg border border-dashed border-borderGray py-10">
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                            <Flex vertical gap={2}>
                                <Text strong>You’re all caught up</Text>
                                <Text type="secondary">
                                    Anything your team sends for approval shows up here. Requests
                                    wait for you, even while you’re on leave.
                                </Text>
                            </Flex>
                        }
                    />
                </div>
            ) : (
                <Flex vertical gap={12}>
                    {shown.map(row => (
                        <div
                            key={keyOf(row)}
                            className="grid min-w-0 grid-cols-[28px_minmax(0,1fr)] items-start gap-2"
                        >
                            <Checkbox
                                className="mt-5 justify-self-center"
                                aria-label="Select"
                                checked={!!selected[keyOf(row)]}
                                onChange={event =>
                                    setSelected(current => ({
                                        ...current,
                                        [keyOf(row)]: event.target.checked,
                                    }))
                                }
                            />
                            <RequestCard
                                row={row}
                                onView={() => onView(row)}
                                onDecide={action => onDecide(row, action)}
                            />
                        </div>
                    ))}
                </Flex>
            )}

            <Text type="secondary" className="text-xs">
                {INBOX_FOOTNOTE}
            </Text>
        </Flex>
    );
};

export default ApprovalsTab;
