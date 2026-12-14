import { useMemo, useState } from 'react';

import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Flex, Input, Progress, theme } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import { ServiceItem, ServiceKind, ServiceRankBy, ServicesOverview } from '../../types';
import { formatCount } from '../../utils/format';
import {
    LIST_TEXT,
    RankedService,
    TOP_SERVICES_COUNT,
    formatRankValue,
    isCollected,
    matchesNameOrCategory,
    rankChange,
    rankServices,
    rankValue,
} from '../../utils/services';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS } from '../../utils/styles';
import ChangePill from '../common/ChangePill';
import PillToggle from '../common/PillToggle';
import SectionHeader from '../common/SectionHeader';

const LIST_OPTIONS: { label: string; value: ServiceKind }[] = [
    { label: LIST_TEXT.service.toggle, value: 'service' },
    { label: LIST_TEXT.plan.toggle, value: 'plan' },
];

const rankOptions = (kind: ServiceKind): { label: string; value: ServiceRankBy }[] => [
    { label: kind === 'service' ? 'GMV' : 'Subscription revenue', value: 'amount' },
    { label: 'Active customers', value: 'activeCustomers' },
    { label: 'New customers', value: 'newCustomers' },
];

const MEASURE_TITLE: Record<ServiceKind, Record<ServiceRankBy, string>> = {
    service: {
        amount: 'GMV',
        activeCustomers: 'active customers',
        newCustomers: 'new customers',
    },
    plan: {
        amount: 'subscription revenue',
        activeCustomers: 'active customers',
        newCustomers: 'new customers',
    },
};

const MEASURE_SUBTITLE: Record<ServiceKind, Record<ServiceRankBy, string>> = {
    service: {
        amount: 'All time, including tax · change vs the month before',
        activeCustomers: 'A successful order in the last 30 days · change vs 30 days before',
        newCustomers: 'Used it for the first time this month · change vs the month before',
    },
    plan: {
        amount: 'All time, including tax · change vs the month before',
        activeCustomers: 'An active subscription today · change vs 30 days before',
        newCustomers: 'Subscribed for the first time this month · change vs the month before',
    },
};

const COLUMN_LABEL_CLASS =
    'whitespace-nowrap text-[11px] font-medium uppercase tracking-wide text-textGray';

const VALUE_GROUP_CLASS = 'w-20 shrink-0 md:w-auto md:!flex-row md:!items-center md:!gap-3';

const VALUE_CLASS = 'text-end md:w-20';

const CHANGE_CLASS = 'md:w-24';

const MEASURE_COLUMN: Record<ServiceKind, Record<ServiceRankBy, string>> = {
    service: { amount: 'GMV', activeCustomers: 'Active', newCustomers: 'New' },
    plan: { amount: 'Revenue', activeCustomers: 'Active', newCustomers: 'New' },
};

interface RankRowProps {
    entry: RankedService;
    rankBy: ServiceRankBy;
    topValue: number;
    isSelected: boolean;
    onSelect: (item: ServiceItem) => void;
}

const RankRow = ({ entry, rankBy, topValue, isSelected, onSelect }: RankRowProps) => {
    const {
        token: { colorPrimary, colorPrimaryBorder, colorFillQuaternary },
    } = theme.useToken();
    const { rank, item } = entry;
    const value = rankValue(item, rankBy);
    const isTopThree = rank <= 3;

    return (
        <Button
            type="text"
            block
            aria-current={isSelected ? 'true' : undefined}
            onClick={() => onSelect(item)}
            className={`!flex !h-auto !items-center !justify-start !gap-2 !rounded-none !border-0 !border-b !border-l-[3px] !border-solid !border-b-borderDivider !px-3 !py-3 !text-left hover:!bg-brandColor/5 md:!gap-3 ${isSelected ? '!border-l-brandColor !bg-brandColor/5' : '!border-l-transparent'}`}
        >
            <Flex
                align="center"
                justify="center"
                className={`size-6 shrink-0 rounded-full text-xs font-semibold ${isTopThree ? 'bg-brandColor text-white' : 'bg-surfaceGray text-textGray'}`}
            >
                {rank}
            </Flex>
            <Flex vertical className="min-w-0 flex-1 md:w-60 md:flex-none">
                <TypographyText className="truncate text-sm font-semibold">
                    {item.name}
                </TypographyText>
                <TypographyText className="truncate text-xs text-textGray">
                    {item.category} · {formatCount(item.activeCustomers)} active customers
                </TypographyText>
            </Flex>
            <Progress
                percent={topValue > 0 ? (value / topValue) * 100 : 0}
                showInfo={false}
                strokeColor={isTopThree ? colorPrimary : colorPrimaryBorder}
                trailColor={colorFillQuaternary}
                className="!m-0 hidden flex-1 md:block"
            />
            <Flex vertical align="end" gap={4} className={VALUE_GROUP_CLASS}>
                <Flex vertical align="end" className={VALUE_CLASS}>
                    <TypographyText className="whitespace-nowrap text-sm font-semibold">
                        {formatRankValue(value, rankBy)}
                    </TypographyText>
                    {rankBy === 'amount' && isCollected(item) && (
                        <TypographyText className="text-[11px] leading-tight text-textGray">
                            collected
                        </TypographyText>
                    )}
                </Flex>
                <Flex justify="end" className={CHANGE_CLASS}>
                    <ChangePill change={rankChange(item, rankBy)} />
                </Flex>
            </Flex>
        </Button>
    );
};

interface BestPerformingProps {
    overview: ServicesOverview;
    list: ServiceKind;
    onListChange: (list: ServiceKind) => void;
    selectedKey?: string;
    onSelect: (item: ServiceItem) => void;
    onViewAll: () => void;
}

const BestPerforming = ({
    overview,
    list,
    onListChange,
    selectedKey,
    onSelect,
    onViewAll,
}: BestPerformingProps) => {
    const [rankBy, setRankBy] = useState<ServiceRankBy>('amount');
    const [query, setQuery] = useState('');
    const items = list === 'service' ? overview.services : overview.plans;
    const text = LIST_TEXT[list];

    const ranked = useMemo(() => rankServices(items, rankBy), [items, rankBy]);
    const matches = useMemo(
        () => ranked.filter(entry => matchesNameOrCategory(entry.item, query)),
        [ranked, query]
    );
    const top = matches.slice(0, TOP_SERVICES_COUNT);
    const topValue = ranked.length ? rankValue(ranked[0].item, rankBy) : 0;

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={1}
                title="Best performing services"
                info="Services ranked from best to lowest by the measure you choose. GMV = value of successful orders, including tax (for plans and add-ons: subscription revenue). Active customers = an order in the last 30 days, or an active subscription. Click a service to see it in detail below."
            />
            <Card className={CARD_CLASS}>
                <Flex vertical gap={16}>
                    <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                        <Flex vertical>
                            <TypographyText className={CARD_TITLE_CLASS}>
                                Top {text.itemsNoun} by {MEASURE_TITLE[list][rankBy]}
                            </TypographyText>
                            <TypographyText className={CARD_SUBTITLE_CLASS}>
                                {MEASURE_SUBTITLE[list][rankBy]}
                            </TypographyText>
                        </Flex>
                        <Flex wrap="wrap" gap={8}>
                            <PillToggle
                                options={LIST_OPTIONS}
                                value={list}
                                onChange={onListChange}
                            />
                            <PillToggle
                                options={rankOptions(list)}
                                value={rankBy}
                                onChange={setRankBy}
                                tone="brand"
                            />
                        </Flex>
                    </Flex>
                    <Input
                        allowClear
                        size="large"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        prefix={<SearchOutlined className="text-textGray" />}
                        placeholder={`Search ${text.itemsNoun} by name or ${list === 'service' ? 'category' : 'type'}`}
                        aria-label={`Search ${text.itemsNoun}`}
                        className="!rounded-full !border-borderDivider !bg-surfaceGray"
                    />
                    <Flex vertical>
                        <Flex
                            align="center"
                            className="gap-2 border-0 border-b border-l-[3px] border-b-borderDivider border-l-transparent px-3 pb-2 md:gap-3"
                        >
                            <TypographyText
                                className={`w-6 shrink-0 text-center ${COLUMN_LABEL_CLASS}`}
                            >
                                #
                            </TypographyText>
                            <TypographyText
                                className={`min-w-0 flex-1 md:w-60 md:flex-none ${COLUMN_LABEL_CLASS}`}
                            >
                                {text.columnTitle}
                            </TypographyText>
                            <TypographyText className="hidden flex-1 md:block"> </TypographyText>
                            <Flex vertical align="end" gap={2} className={VALUE_GROUP_CLASS}>
                                <TypographyText className={`${VALUE_CLASS} ${COLUMN_LABEL_CLASS}`}>
                                    {MEASURE_COLUMN[list][rankBy]}
                                </TypographyText>
                                <TypographyText
                                    className={`text-end ${CHANGE_CLASS} ${COLUMN_LABEL_CLASS}`}
                                >
                                    vs previous
                                </TypographyText>
                            </Flex>
                        </Flex>
                        {top.map(entry => (
                            <RankRow
                                key={entry.item.key}
                                entry={entry}
                                rankBy={rankBy}
                                topValue={topValue}
                                isSelected={entry.item.key === selectedKey}
                                onSelect={onSelect}
                            />
                        ))}
                        {top.length === 0 && (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description={`No ${text.itemsNoun} match “${query.trim()}”`}
                                className="py-4"
                            />
                        )}
                    </Flex>
                    <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                        <TypographyText className="text-xs text-textGray">
                            Showing top {top.length} of {formatCount(matches.length)}{' '}
                            {text.itemsNoun}
                        </TypographyText>
                        <Button
                            type="primary"
                            shape="round"
                            icon={<ArrowRightOutlined />}
                            iconPosition="end"
                            onClick={onViewAll}
                        >
                            View all {text.itemsNoun}
                        </Button>
                    </Flex>
                </Flex>
            </Card>
        </Flex>
    );
};

export default BestPerforming;
