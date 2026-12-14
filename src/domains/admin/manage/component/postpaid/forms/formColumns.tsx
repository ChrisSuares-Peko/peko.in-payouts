import { Button, Typography } from 'antd';

import { GenericColumns } from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDate } from '@utils/dateFormat';

import { FORM_STATUS_META } from './statusMeta';
import { OnboardingFormRow, OnboardingFormStatus } from '../../../types/postpaid/forms';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type ColumnOptions = {
    onOpen: (row: OnboardingFormRow) => void;
};

const buildFormColumns = ({ onOpen }: ColumnOptions): GenericColumns<OnboardingFormRow> => [
    {
        title: 'Form',
        dataIndex: 'name',
        key: 'name',
        width: 260,
        neverFold: true,
        render: (name: string) => (
            <Text ellipsis={{ tooltip: name }} className="font-medium text-textHeadings">
                {name}
            </Text>
        ),
    },
    {
        title: 'Version',
        dataIndex: 'version',
        key: 'version',
        width: 100,
        render: (version: number) => <Text className="text-sm">v{version}</Text>,
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 130,
        render: (status: OnboardingFormStatus) => {
            const meta = FORM_STATUS_META[status] ?? FORM_STATUS_META.draft;
            return <StatusTag tone={meta.tone} label={meta.label} />;
        },
    },
    {
        title: 'Published by',
        dataIndex: 'publishedBy',
        key: 'publishedBy',
        width: 160,
        render: (publishedBy: string | null, row: OnboardingFormRow) => (
            <AdminName username={publishedBy} name={row.publishedByName} />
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
        render: (_: string, row: OnboardingFormRow) => (
            <Button size="small" type="primary" onClick={() => onOpen(row)}>
                Open
            </Button>
        ),
    },
];

export default buildFormColumns;
