import { CreditCardOutlined } from '@ant-design/icons';
import { Flex, Tooltip, Typography } from 'antd';

import StatusPill from '../../../../Reports/accountingExport/components/common/StatusPill';
import { ExportRow } from '../../../../Reports/accountingExport/types';
import { awaitingOriginal, kindMeta } from '../../../../Reports/accountingExport/utils/entries';

const { Text } = Typography;

const REJECTED_FALLBACK = 'Marked as not a company expense';

const CardTransactionCell = ({ row }: { row: ExportRow }) => {
    const meta = kindMeta(row.kind);
    const card = row.card ?? null;
    return (
        <Flex vertical className="min-w-0">
            <Flex align="center" gap={8} wrap className="min-w-0">
                <Text className="font-medium text-textHeadings">{row.operator}</Text>
                <Tooltip title={meta.description}>
                    <span className="inline-flex">
                        <StatusPill
                            size="sm"
                            tone={meta.tone}
                            label={row.kindLabel || meta.label}
                        />
                    </span>
                </Tooltip>
                {card?.approval === 'Rejected' && (
                    <Tooltip title={card.approvalReason || REJECTED_FALLBACK}>
                        <span className="inline-flex">
                            <StatusPill size="sm" tone="danger" label="Rejected" />
                        </span>
                    </Tooltip>
                )}
            </Flex>
            {card?.last4 && (
                <Text className="flex items-center gap-1 text-xs text-textHeadings">
                    <CreditCardOutlined className="text-textGreyLight" />
                    <span className="truncate">
                        {`•••• ${card.last4}${card.member ? ` · ${card.member}` : ''}`}
                    </span>
                </Text>
            )}
            <Text className="text-xs text-textBody">
                {`${row.serviceCategory ?? '—'} · ${row.paymentMode ?? '—'}`}
            </Text>
            <Text className="text-xs text-textBody">#{row.corporateTxnId}</Text>
            {awaitingOriginal(row) && (
                <Text className="text-xs text-warning">Export the original first</Text>
            )}
        </Flex>
    );
};

export default CardTransactionCell;
