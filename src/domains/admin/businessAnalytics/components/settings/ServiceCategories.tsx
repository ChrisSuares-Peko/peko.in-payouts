import { useMemo, useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Tag } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import ServiceCategoryModal from './ServiceCategoryModal';
import {
    ServiceCategories as ServiceCategoryList,
    ServiceCategoryInput,
    ServiceCategoryRow,
} from '../../types';
import { formatCount } from '../../utils/format';
import { matchesText } from '../../utils/services';
import {
    CARD_CLASS,
    CARD_SUBTITLE_CLASS,
    CARD_TITLE_CLASS,
    LABELLED_TABLE_CLASS,
} from '../../utils/styles';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

type CategoryFilter = 'all' | 'missing' | 'shown' | 'hidden';

const TAG_CLASS = '!m-0 !rounded-full !px-2.5 !text-xs !font-medium';

const FILTERS: Record<CategoryFilter, (row: ServiceCategoryRow) => boolean> = {
    all: () => true,
    missing: row => !row.category,
    shown: row => !!row.category && row.showOnDashboard === true,
    hidden: row => !!row.category && row.showOnDashboard === false,
};

const matchesQuery = (row: ServiceCategoryRow, query: string) =>
    [row.name, row.accessKey, row.category ?? '', row.displayName ?? ''].some(text =>
        matchesText(text, query)
    );

const categoryColumns = (
    canEdit: boolean,
    onEdit: (row: ServiceCategoryRow) => void
): GenericColumns<ServiceCategoryRow> => [
    {
        title: 'Service',
        dataIndex: 'name',
        key: 'name',
        width: 260,
        neverFold: true,
        sorter: (a, b) => a.name.localeCompare(b.name),
        render: (name: string, row: ServiceCategoryRow) => (
            <Flex vertical>
                <span className="font-semibold">{name}</span>
                <span className="text-xs text-textGray">{row.accessKey}</span>
            </Flex>
        ),
    },
    {
        title: 'Service status',
        dataIndex: 'isActive',
        key: 'isActive',
        width: 130,
        render: (isActive: boolean) => (
            <span className="text-textGray">{isActive ? 'Active' : 'Inactive'}</span>
        ),
    },
    {
        title: 'Dashboard category',
        dataIndex: 'category',
        key: 'category',
        width: 220,
        neverFold: true,
        sorter: (a, b) => (a.category ?? '').localeCompare(b.category ?? ''),
        render: (category: string | null) =>
            category ? (
                <span>{category}</span>
            ) : (
                <Tag bordered={false} className={`${TAG_CLASS} !bg-brandColor !text-white`}>
                    Needs a category
                </Tag>
            ),
    },
    {
        title: 'Name on the dashboard',
        dataIndex: 'displayName',
        key: 'displayName',
        width: 220,
        render: (displayName: string | null) => (
            <span className="text-textGray">{displayName ?? '–'}</span>
        ),
    },
    {
        title: 'On the dashboard',
        dataIndex: 'showOnDashboard',
        key: 'showOnDashboard',
        width: 150,
        neverFold: true,
        render: (showOnDashboard: boolean | null) => {
            if (showOnDashboard === null) return <span className="text-textGray">–</span>;
            return (
                <Tag
                    bordered={false}
                    className={`${TAG_CLASS} ${showOnDashboard ? '!bg-brandColor/10 !text-brandColor' : '!bg-borderGray !text-textGray'}`}
                >
                    {showOnDashboard ? 'Shown' : 'Hidden'}
                </Tag>
            );
        },
    },
    ...(canEdit
        ? [
              {
                  title: '',
                  key: 'edit',
                  width: 120,
                  neverFold: true,
                  align: 'right' as const,
                  render: (_: unknown, row: ServiceCategoryRow) => (
                      <Button
                          type="link"
                          className="!px-0 !text-brandColor"
                          onClick={() => onEdit(row)}
                      >
                          {row.category ? 'Edit' : 'Set category'}
                      </Button>
                  ),
              },
          ]
        : []),
];

interface ServiceCategoriesProps {
    data: ServiceCategoryList;
    canEdit: boolean;
    onSave: (id: string, input: ServiceCategoryInput) => Promise<boolean>;
}

const ServiceCategories = ({ data, canEdit, onSave }: ServiceCategoriesProps) => {
    const [filter, setFilter] = useState<CategoryFilter>('all');
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState<ServiceCategoryRow>();

    const counts = useMemo(
        () => ({
            missing: data.services.filter(FILTERS.missing).length,
            shown: data.services.filter(FILTERS.shown).length,
            hidden: data.services.filter(FILTERS.hidden).length,
        }),
        [data.services]
    );
    const visible = useMemo(
        () => data.services.filter(row => FILTERS[filter](row) && matchesQuery(row, query)),
        [data.services, filter, query]
    );
    const columns = useMemo(() => categoryColumns(canEdit, setEditing), [canEdit]);
    const filterOptions: { label: string; value: CategoryFilter }[] = [
        { label: 'All', value: 'all' },
        { label: `Needs a category · ${counts.missing}`, value: 'missing' },
        { label: `Shown · ${counts.shown}`, value: 'shown' },
        { label: `Hidden · ${counts.hidden}`, value: 'hidden' },
    ];

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={1}
                title="Service categories"
                info="The category each service is grouped under on the Services tab, whether it shows there, and the name it shows under. A service with no category stays off the dashboard until it gets one."
            />
            <Card className={CARD_CLASS}>
                <Flex vertical gap={16}>
                    <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                        <Flex vertical>
                            <TypographyText className={CARD_TITLE_CLASS}>
                                Dashboard categories for every service
                            </TypographyText>
                            <TypographyText className={CARD_SUBTITLE_CLASS}>
                                {formatCount(data.services.length)} services ·{' '}
                                {formatCount(counts.missing)} need a category ·{' '}
                                {formatCount(counts.shown)} on the dashboard
                                {!canEdit && ' · view only: changes need update access to Settings'}
                            </TypographyText>
                        </Flex>
                        <PillToggle options={filterOptions} value={filter} onChange={setFilter} />
                    </Flex>
                    <Input
                        allowClear
                        size="large"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        prefix={<SearchOutlined className="text-textGray" />}
                        placeholder="Search by service, access key or category"
                        aria-label="Search service categories"
                        className="!rounded-full !border-borderDivider !bg-surfaceGray"
                    />
                    <div className="w-full overflow-x-auto [&>.ant-flex:first-child]:!mb-0">
                        <GenericTable
                            columns={columns}
                            dataSource={visible}
                            rowKey="id"
                            className={LABELLED_TABLE_CLASS}
                            showSorterTooltip={false}
                            locale={{ emptyText: 'No services match these filters' }}
                        />
                    </div>
                </Flex>
            </Card>
            {editing && (
                <ServiceCategoryModal
                    service={editing}
                    categories={data.categories}
                    onCancel={() => setEditing(undefined)}
                    onSave={input => onSave(editing.id, input)}
                />
            )}
        </Flex>
    );
};

export default ServiceCategories;
