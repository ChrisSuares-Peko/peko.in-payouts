import { useState } from 'react';

import { CloseCircleFilled, InfoCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Flex, Popover, Tooltip, Typography } from 'antd';

import { ExportRow } from '../../types';
import { awaitingOriginal, kindMeta } from '../../utils/entries';
import { dateTime } from '../../utils/format';
import StatusPill from '../common/StatusPill';

const { Text } = Typography;

interface ExportStatusCellProps {
    row: ExportRow;
    retrying: boolean;
    onRetry: (row: ExportRow) => void;
}

const ExportStatusCell = ({ row, retrying, onRetry }: ExportStatusCellProps) => {
    const [open, setOpen] = useState(false);
    const status = row.record?.status;

    if (!row.exportable) {
        return (
            <Tooltip title={kindMeta(row.kind).description}>
                <span>
                    <StatusPill tone="neutral" label="Not exported" />
                </span>
            </Tooltip>
        );
    }
    if (!status) {
        if (awaitingOriginal(row)) {
            return (
                <Tooltip title="Zoho Books links a refund to the expense it refunds. Export the original row first, or select both rows together.">
                    <span>
                        <StatusPill tone="neutral" label="Awaiting original" />
                    </span>
                </Tooltip>
            );
        }
        return <StatusPill tone="neutral" label="Unexported" />;
    }
    if (status === 'PENDING') return <StatusPill tone="info" label="Queued" />;
    if (status === 'EXPORTED') {
        const reference = row.record?.providerEntryId
            ? ` · Zoho ref ${row.record.providerEntryId}`
            : '';
        return (
            <Tooltip title={`Exported on ${dateTime(row.record?.exportedAt)}${reference}`}>
                <span>
                    <StatusPill tone="info" label="Exported" />
                </span>
            </Tooltip>
        );
    }

    const message = row.record?.errorMessage || 'Export failed';
    const hint = row.record?.errorHint || null;
    return (
        <Flex align="center" gap={4}>
            <StatusPill tone="danger" label="Failed" />
            <Popover
                open={open}
                onOpenChange={setOpen}
                trigger="click"
                placement="topRight"
                content={
                    <Flex vertical gap={12} className="w-80">
                        <Flex gap={8} align="start">
                            <CloseCircleFilled className="mt-1 text-danger" />
                            <Flex vertical gap={4} className="min-w-0">
                                <Text className="font-semibold text-textHeadings">
                                    Export failed
                                </Text>
                                <Text className="text-textHeadings">{message}</Text>
                                {hint && <Text className="text-textBody">{hint}</Text>}
                                <Text className="text-xs text-textGreyLight">
                                    Last attempt: {dateTime(row.record?.errorAt)}
                                </Text>
                            </Flex>
                        </Flex>
                        <Flex justify="end" gap={8}>
                            <Button size="small" className="rounded" onClick={() => setOpen(false)}>
                                Close
                            </Button>
                            <Button
                                size="small"
                                type="primary"
                                danger
                                className="rounded"
                                icon={<ReloadOutlined />}
                                loading={retrying}
                                onClick={() => {
                                    setOpen(false);
                                    onRetry(row);
                                }}
                            >
                                Retry export
                            </Button>
                        </Flex>
                    </Flex>
                }
            >
                <Button
                    type="text"
                    size="small"
                    aria-label="Why the export failed"
                    icon={<InfoCircleOutlined />}
                    className="text-textGreyLight"
                />
            </Popover>
        </Flex>
    );
};

export default ExportStatusCell;
