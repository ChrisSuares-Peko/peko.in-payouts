import { ReactNode, useMemo } from 'react';

import {
    BankOutlined,
    ClockCircleOutlined,
    FileTextOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Button, Empty, Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { useAppSelector } from '@src/hooks/store';
import { formatWaiting } from '@utils/dateFormat';

import { nextUpAction, nextUpLink } from './overviewLinks';
import { itemsLabel } from './overviewText';
import { NextUpEntry, NextUpKind } from '../../../types/postpaid/overview';

const { Text, Title } = Typography;

const KIND_META: Record<NextUpKind, { icon: ReactNode; label: string }> = {
    application: { icon: <FileTextOutlined />, label: 'Application' },
    approval: { icon: <SafetyCertificateOutlined />, label: 'Approval' },
    payment: { icon: <BankOutlined />, label: 'Bank transfer' },
};

type NextUpTableProps = {
    entries: NextUpEntry[];
    loading: boolean;
};

const NextUpTable = ({ entries, loading }: NextUpTableProps) => {
    const sessionUsername = useAppSelector(state => state.reducer.auth?.username || null);
    const columns = useMemo(
        () => [
            {
                title: 'Type',
                dataIndex: 'kind',
                key: 'kind',
                width: 150,
                render: (kind: NextUpKind) => (
                    <Flex align="center" gap={8}>
                        <Flex align="center" className="text-base text-brandColor" aria-hidden>
                            {KIND_META[kind].icon}
                        </Flex>
                        <Text className="text-sm text-textHeadings">{KIND_META[kind].label}</Text>
                    </Flex>
                ),
            },
            {
                title: 'What',
                dataIndex: 'title',
                key: 'title',
                render: (title: string) => (
                    <Text ellipsis={{ tooltip: title }} className="text-sm text-textHeadings">
                        {title}
                    </Text>
                ),
            },
            {
                title: 'Corporate or requester',
                dataIndex: 'subject',
                key: 'subject',
                width: 240,
                render: (subject: string | null) => (
                    <Text className="text-sm text-textBody">{subject ?? '-'}</Text>
                ),
            },
            {
                title: 'Waiting',
                dataIndex: 'since',
                key: 'since',
                width: 130,
                render: (since: string | null) => (
                    <Flex align="center" gap={6}>
                        <ClockCircleOutlined className="text-muted" aria-hidden />
                        <Text className="text-sm text-textBody">
                            {since ? formatWaiting(since) : '-'}
                        </Text>
                    </Flex>
                ),
            },
            {
                title: '',
                dataIndex: 'id',
                key: 'action',
                width: 130,
                render: (_: string, entry: NextUpEntry) => (
                    <Link to={nextUpLink(entry, sessionUsername)}>
                        <Button
                            size="small"
                            type={entry.kind === 'application' ? 'primary' : 'default'}
                        >
                            {nextUpAction(entry)}
                        </Button>
                    </Link>
                ),
            },
        ],
        [sessionUsername]
    );

    return (
        <Flex
            vertical
            gap={12}
            component="section"
            aria-label="Next up"
            className="rounded-2xl border border-borderCard bg-white p-5"
        >
            <Flex justify="space-between" align="start" gap={12} wrap>
                <Flex vertical gap={2}>
                    <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
                        Next up
                    </Title>
                    <Text className="text-sm text-muted">
                        Everything waiting on Postpaid ops, oldest first.
                    </Text>
                </Flex>
                <StatusTag tone="muted" dot={false} label={itemsLabel(entries.length)} />
            </Flex>
            <GenericTable
                columns={columns}
                dataSource={entries}
                loading={loading}
                rowKey={(entry: NextUpEntry) => `${entry.kind}-${entry.id}`}
                pagination={false}
                locale={{
                    emptyText: (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Nothing is waiting for you."
                        />
                    ),
                }}
            />
        </Flex>
    );
};

export default NextUpTable;
