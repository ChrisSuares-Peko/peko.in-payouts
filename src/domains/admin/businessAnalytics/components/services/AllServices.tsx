import { KeyboardEvent, useMemo, useState } from 'react';

import { ArrowLeftOutlined, SearchOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Select } from 'antd';
import type { SortOrder } from 'antd/es/table/interface';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import { ServiceItem, ServiceKind, ServicesOverview } from '../../types';
import { formatCompactINR, formatCount } from '../../utils/format';
import {
    LIST_TEXT,
    MEASURE_TEXT,
    changeBetween,
    changeSortValue,
    isCollected,
    matchesNameOrCategory,
} from '../../utils/services';
import {
    CARD_CLASS,
    CARD_SUBTITLE_CLASS,
    CARD_TITLE_CLASS,
    CLICKABLE_TABLE_CLASS,
} from '../../utils/styles';
import ChangePill from '../common/ChangePill';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

const ALL_CATEGORIES = 'all';

const LIST_OPTIONS: { label: string; value: ServiceKind }[] = [
    { label: LIST_TEXT.service.toggle, value: 'service' },
    { label: LIST_TEXT.plan.toggle, value: 'plan' },
];

const HIGHEST_FIRST: SortOrder[] = ['descend', 'ascend'];

const byNumber =
    (field: 'amountRank' | 'activeCustomers' | 'totalCustomers' | 'transactions' | 'amount') =>
    (a: ServiceItem, b: ServiceItem) =>
        a[field] - b[field];

const renderCount = (value: number) => <span className="font-semibold">{formatCount(value)}</span>;

const withCollectedNote = (value: string, item: ServiceItem, note: string) => (
    <span className="whitespace-nowrap">
        <span className="font-semibold">{value}</span>
        {isCollected(item) && <span className="text-xs text-textGray"> {note}</span>}
    </span>
);

const listColumns = (list: ServiceKind): GenericColumns<ServiceItem> => {
    const text = LIST_TEXT[list];
    const measureText = MEASURE_TEXT[text.measure];
    return [
        {
            title: '#',
            dataIndex: 'amountRank',
            key: 'amountRank',
            width: 56,
            neverFold: true,
            sorter: byNumber('amountRank'),
            render: (rank: number) => <span className="text-textGray">{rank}</span>,
        },
        {
            title: text.columnTitle,
            dataIndex: 'name',
            key: 'name',
            width: 240,
            neverFold: true,
            sorter: (a, b) => a.name.localeCompare(b.name),
            render: (name: string) => <span className="font-semibold">{name}</span>,
        },
        {
            title: text.categoryTitle,
            dataIndex: 'category',
            key: 'category',
            width: 200,
            sorter: (a, b) => a.category.localeCompare(b.category),
            render: (category: string) => (
                <span className="text-xs font-medium text-textGray">{category}</span>
            ),
        },
        {
            title: 'Active customers',
            dataIndex: 'activeCustomers',
            key: 'activeCustomers',
            width: 130,
            align: 'right',
            sorter: byNumber('activeCustomers'),
            sortDirections: HIGHEST_FIRST,
            render: renderCount,
        },
        {
            title: 'Total customers',
            dataIndex: 'totalCustomers',
            key: 'totalCustomers',
            width: 130,
            align: 'right',
            sorter: byNumber('totalCustomers'),
            sortDirections: HIGHEST_FIRST,
            render: renderCount,
        },
        {
            title: measureText.transactions,
            dataIndex: 'transactions',
            key: 'transactions',
            width: 120,
            align: 'right',
            sorter: byNumber('transactions'),
            sortDirections: HIGHEST_FIRST,
            render: (transactions: number, item: ServiceItem) =>
                withCollectedNote(formatCount(transactions), item, 'payments'),
        },
        {
            title: measureText.amount,
            dataIndex: 'amount',
            key: 'amount',
            width: 150,
            align: 'right',
            neverFold: true,
            sorter: byNumber('amount'),
            sortDirections: HIGHEST_FIRST,
            defaultSortOrder: 'descend',
            render: (amount: number, item: ServiceItem) =>
                withCollectedNote(formatCompactINR(amount), item, 'collected'),
        },
        {
            title: 'vs previous month',
            dataIndex: 'amountThisMonth',
            key: 'change',
            width: 140,
            align: 'right',
            sorter: (a, b) =>
                changeSortValue(a.amountThisMonth, a.amountPreviousMonth) -
                changeSortValue(b.amountThisMonth, b.amountPreviousMonth),
            sortDirections: HIGHEST_FIRST,
            render: (amountThisMonth: number, item: ServiceItem) => (
                <ChangePill change={changeBetween(amountThisMonth, item.amountPreviousMonth)} />
            ),
        },
    ];
};

interface AllServicesProps {
    overview: ServicesOverview;
    list: ServiceKind;
    onListChange: (list: ServiceKind) => void;
    onOpen: (item: ServiceItem) => void;
    onBack: () => void;
}

const AllServices = ({ overview, list, onListChange, onOpen, onBack }: AllServicesProps) => {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState(ALL_CATEGORIES);
    const items = list === 'service' ? overview.services : overview.plans;
    const text = LIST_TEXT[list];

    const columns = useMemo(() => listColumns(list), [list]);
    const categoryOptions = useMemo(
        () => [
            { value: ALL_CATEGORIES, label: text.allCategories },
            ...Array.from(new Set(items.map(item => item.category)))
                .sort((a, b) => a.localeCompare(b))
                .map(value => ({ value, label: value })),
        ],
        [items, text.allCategories]
    );
    const visible = useMemo(
        () =>
            items.filter(
                item =>
                    (category === ALL_CATEGORIES || item.category === category) &&
                    matchesNameOrCategory(item, query)
            ),
        [items, category, query]
    );

    const changeList = (next: ServiceKind) => {
        setCategory(ALL_CATEGORIES);
        onListChange(next);
    };

    return (
        <Flex vertical gap={12}>
            <Button
                type="link"
                icon={<ArrowLeftOutlined />}
                onClick={onBack}
                className="!h-auto self-start !p-0 !font-semibold !text-brandColor"
            >
                Back to services overview
            </Button>
            <SectionHeader index={<UnorderedListOutlined />} title={`All ${text.itemsNoun}`} />
            <Card className={CARD_CLASS}>
                <Flex vertical gap={16}>
                    <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                        <Flex vertical>
                            <TypographyText className={CARD_TITLE_CLASS}>
                                All {text.itemsNoun}
                            </TypographyText>
                            <TypographyText className={CARD_SUBTITLE_CLASS}>
                                {formatCount(visible.length)} of {formatCount(items.length)} shown ·
                                ranked by {list === 'service' ? 'GMV' : 'subscription revenue'} (all
                                time, including tax) · click a column to sort, a row to open it
                            </TypographyText>
                        </Flex>
                        <Flex wrap="wrap" gap={8} align="center">
                            <PillToggle options={LIST_OPTIONS} value={list} onChange={changeList} />
                            <Select
                                value={category}
                                onChange={setCategory}
                                options={categoryOptions}
                                aria-label={`Filter by ${text.categoryTitle.toLowerCase()}`}
                                className="min-w-48"
                            />
                        </Flex>
                    </Flex>
                    <Input
                        allowClear
                        size="large"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        prefix={<SearchOutlined className="text-textGray" />}
                        placeholder={`Search ${text.itemsNoun} by name or ${text.categoryTitle.toLowerCase()}`}
                        aria-label={`Search ${text.itemsNoun}`}
                        className="!rounded-full !border-borderDivider !bg-surfaceGray"
                    />
                    <div className="w-full overflow-x-auto [&>.ant-flex:first-child]:!mb-0">
                        <GenericTable
                            columns={columns}
                            dataSource={visible}
                            rowKey="key"
                            className={CLICKABLE_TABLE_CLASS}
                            showSorterTooltip={false}
                            locale={{ emptyText: `No ${text.itemsNoun} match these filters` }}
                            onRow={(item: ServiceItem) => ({
                                tabIndex: 0,
                                onClick: () => onOpen(item),
                                onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                                    if (event.key === 'Enter') onOpen(item);
                                },
                            })}
                        />
                    </div>
                </Flex>
            </Card>
        </Flex>
    );
};

export default AllServices;
