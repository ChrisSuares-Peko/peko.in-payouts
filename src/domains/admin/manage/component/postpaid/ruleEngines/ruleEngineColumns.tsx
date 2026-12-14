import { Button, Flex, Typography } from 'antd';

import { GenericColumns } from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDate } from '@utils/dateFormat';

import { RULE_ENGINE_STATUS_META } from './statusMeta';
import { RuleEngineRow, RuleEngineStatus } from '../../../types/postpaid/ruleEngines';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type ColumnOptions = {
    onOpen: (row: RuleEngineRow) => void;
};

const buildRuleEngineColumns = ({ onOpen }: ColumnOptions): GenericColumns<RuleEngineRow> => [
    {
        title: 'Engine',
        dataIndex: 'name',
        key: 'name',
        width: 260,
        neverFold: true,
        render: (name: string, row: RuleEngineRow) => (
            <Flex vertical gap={2}>
                <Flex align="center" gap={8}>
                    <Text ellipsis={{ tooltip: name }} className="font-medium text-textHeadings">
                        {name}
                    </Text>
                    {row.isDefault && <StatusTag tone="muted" dot={false} label="Default" />}
                </Flex>
                <Text className="text-xs text-textGreyLight">{row.category || 'No category'}</Text>
            </Flex>
        ),
    },
    {
        title: 'Version',
        dataIndex: 'version',
        key: 'version',
        width: 110,
        render: (version: number) => (
            <Text className="text-sm">{version === 0 ? 'Not published' : `v${version}`}</Text>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 130,
        render: (status: RuleEngineStatus) => {
            const meta = RULE_ENGINE_STATUS_META[status] ?? RULE_ENGINE_STATUS_META.draft;
            return <StatusTag tone={meta.tone} label={meta.label} />;
        },
    },
    {
        title: 'Published',
        dataIndex: 'publishedAt',
        key: 'publishedAt',
        width: 240,
        render: (publishedAt: string | null, row: RuleEngineRow) =>
            publishedAt ? (
                <Flex align="center" gap={6} wrap>
                    <Text className="text-sm">{formatShortDate(publishedAt)} ·</Text>
                    <AdminName username={row.publishedBy} name={row.publishedByName} />
                </Flex>
            ) : (
                <Text className="text-sm text-textGreyLight">-</Text>
            ),
    },
    {
        title: 'Updated',
        dataIndex: 'updatedAt',
        key: 'updatedAt',
        width: 150,
        render: (updatedAt: string) => (
            <Text className="text-sm">{formatShortDate(updatedAt)}</Text>
        ),
    },
    {
        title: 'Action',
        dataIndex: 'id',
        key: 'action',
        width: 110,
        neverFold: true,
        render: (_: string, row: RuleEngineRow) => (
            <Button size="small" type="primary" onClick={() => onOpen(row)}>
                Open
            </Button>
        ),
    },
];

export default buildRuleEngineColumns;
