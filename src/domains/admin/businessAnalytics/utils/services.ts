import { formatCompactINR, formatCount, formatFullINR } from './format';
import {
    ActivityBucket,
    ApiSource,
    CaptionPart,
    Change,
    KpiItem,
    ServiceDetail,
    ServiceItem,
    ServiceKind,
    ServiceMeasure,
    ServicePeriod,
    ServiceRankBy,
    ServiceSelection,
    ServiceTrendMetric,
    ServicesOverview,
    SourceActivity,
} from '../types';

export const TOP_SERVICES_COUNT = 10;

export const PLANS_GROUP_LABEL = 'Plans & add-ons';

export const serviceKey = ({ kind, id }: ServiceSelection) => `${kind}:${id}`;

export const toServiceKind = (value: string | null): ServiceKind | undefined =>
    value === 'service' || value === 'plan' ? value : undefined;

export interface ServicesNavigationState {
    scrollToDetail?: boolean;
}

export const LIST_TEXT: Record<
    ServiceKind,
    {
        toggle: string;
        itemNoun: string;
        itemsNoun: string;
        columnTitle: string;
        categoryTitle: string;
        allCategories: string;
        measure: ServiceMeasure;
    }
> = {
    service: {
        toggle: 'Services',
        itemNoun: 'service',
        itemsNoun: 'services',
        columnTitle: 'Service',
        categoryTitle: 'Category',
        allCategories: 'All categories',
        measure: 'gmv',
    },
    plan: {
        toggle: 'Plans & add-ons',
        itemNoun: 'plan or add-on',
        itemsNoun: 'plans and add-ons',
        columnTitle: 'Plan or add-on',
        categoryTitle: 'Type',
        allCategories: 'All types',
        measure: 'subscriptionRevenue',
    },
};

export const MEASURE_TEXT: Record<
    ServiceMeasure,
    { amount: string; transactions: string; transactionsNoun: string }
> = {
    gmv: { amount: 'GMV', transactions: 'Orders', transactionsNoun: 'orders' },
    collected: { amount: 'Collected', transactions: 'Payments', transactionsNoun: 'payments' },
    subscriptionRevenue: {
        amount: 'Subscription revenue',
        transactions: 'Subscriptions',
        transactionsNoun: 'subscriptions',
    },
};

export const isCollected = (item: { measure: ServiceMeasure }) => item.measure === 'collected';

export const PERIOD_TEXT: Record<
    ServicePeriod,
    { option: string; noun: string; current: string; previous: string; range: string }
> = {
    day: {
        option: 'Daily',
        noun: 'day',
        current: 'today',
        previous: 'yesterday',
        range: 'last 30 days',
    },
    week: {
        option: 'Weekly',
        noun: 'week',
        current: 'this week',
        previous: 'the week before',
        range: 'last 12 weeks',
    },
    month: {
        option: 'Monthly',
        noun: 'month',
        current: 'this month',
        previous: 'the month before',
        range: 'last 12 months',
    },
    year: {
        option: 'Yearly',
        noun: 'year',
        current: 'this year',
        previous: 'the year before',
        range: 'by year',
    },
};

export const PERIOD_OPTIONS: { label: string; value: ServicePeriod }[] = (
    Object.keys(PERIOD_TEXT) as ServicePeriod[]
).map(period => ({ label: PERIOD_TEXT[period].option, value: period }));

export const toServicePeriod = (value: string | null): ServicePeriod | undefined =>
    PERIOD_OPTIONS.find(option => option.value === value)?.value;

export const changeBetween = (current: number, previous: number): Change => {
    if (!previous) return current ? { tone: 'new', text: 'New' } : { tone: 'none', text: '–' };
    const percent = Math.round(((current - previous) / previous) * 100);
    if (percent > 0) return { tone: 'up', text: `${percent}%` };
    if (percent < 0) return { tone: 'down', text: `${Math.abs(percent)}%` };
    return { tone: 'flat', text: '0%' };
};

const CHANGE_ARROW: Record<Change['tone'], string> = {
    up: '▲',
    down: '▼',
    flat: '',
    new: '',
    none: '',
};

export const changeLabel = (change: Change) =>
    [CHANGE_ARROW[change.tone], change.text].filter(Boolean).join(' ');

const CHANGE_SORT_FALLBACK: Partial<Record<Change['tone'], number>> = {
    new: Number.MAX_SAFE_INTEGER,
    none: -Number.MAX_SAFE_INTEGER,
};

export const changeSortValue = (current: number, previous: number) => {
    const change = changeBetween(current, previous);
    return CHANGE_SORT_FALLBACK[change.tone] ?? (current - previous) / previous;
};

export const rankValue = (item: ServiceItem, rankBy: ServiceRankBy) => {
    if (rankBy === 'activeCustomers') return item.activeCustomers;
    if (rankBy === 'newCustomers') return item.newCustomersThisMonth;
    return item.amount;
};

export const rankChange = (item: ServiceItem, rankBy: ServiceRankBy) => {
    if (rankBy === 'activeCustomers') {
        return changeBetween(item.activeCustomers, item.activeCustomersPrevious);
    }
    if (rankBy === 'newCustomers') {
        return changeBetween(item.newCustomersThisMonth, item.newCustomersPreviousMonth);
    }
    return changeBetween(item.amountThisMonth, item.amountPreviousMonth);
};

export const formatRankValue = (value: number, rankBy: ServiceRankBy) =>
    rankBy === 'amount' ? formatCompactINR(value) : formatCount(value);

export interface RankedService {
    rank: number;
    item: ServiceItem;
}

export const rankServices = (items: ServiceItem[], rankBy: ServiceRankBy): RankedService[] =>
    [...items]
        .sort(
            (a, b) =>
                rankValue(b, rankBy) - rankValue(a, rankBy) ||
                b.amount - a.amount ||
                a.name.localeCompare(b.name)
        )
        .map((item, index) => ({ rank: index + 1, item }));

const normalise = (text: string) => text.trim().toLowerCase();

export const matchesNameOrCategory = (item: ServiceItem, query: string) => {
    const needle = normalise(query);
    if (!needle) return true;
    return normalise(item.name).includes(needle) || normalise(item.category).includes(needle);
};

export const matchesText = (text: string, query: string) => {
    const needle = normalise(query);
    return !needle || normalise(text).includes(needle);
};

export const matchesName = (item: ServiceItem, query: string) => matchesText(item.name, query);

export const searchGroupLabel = (item: ServiceItem) =>
    item.kind === 'plan' ? PLANS_GROUP_LABEL : item.category;

export const groupBySearchLabel = (items: ServiceItem[]) =>
    items.reduce<{ label: string; items: ServiceItem[] }[]>((groups, item) => {
        const label = searchGroupLabel(item);
        const group = groups.find(entry => entry.label === label);
        if (group) group.items.push(item);
        else groups.push({ label, items: [item] });
        return groups;
    }, []);

export const resolveSelection = (
    overview: ServicesOverview | undefined,
    requested: ServiceSelection | undefined
): ServiceItem | undefined => {
    if (!overview) return undefined;
    const items = [...overview.services, ...overview.plans];
    const match =
        requested && items.find(item => item.kind === requested.kind && item.id === requested.id);
    return match || overview.services[0] || overview.plans[0];
};

export const adoptionRateText = (customers: number, customersOnPeko: number) => {
    if (!customersOnPeko) return '–';
    const percent = Math.round((customers / customersOnPeko) * 1000) / 10;
    return `${percent}%`;
};

export const visibleSources = (detail: ServiceDetail): ApiSource[] =>
    detail.sources
        .filter(row => row.source !== 'Reseller' || row.totalCustomers > 0)
        .map(row => row.source);

export const sumActivity = (
    bucket: ActivityBucket | undefined,
    field: keyof Omit<SourceActivity, 'source'>
) => (bucket ? bucket.sources.reduce((sum, row) => sum + row[field], 0) : 0);

export const sourceActivity = (bucket: ActivityBucket | undefined, source: ApiSource) =>
    bucket?.sources.find(row => row.source === source);

export const currentAndPrevious = (buckets: ActivityBucket[]) => ({
    current: buckets[buckets.length - 1],
    previous: buckets[buckets.length - 2],
});

export interface ChartPoint {
    key: string;
    label: string;
    fullLabel: string;
    value: number;
    breakdown: { source: ApiSource; value: number }[];
}

const TREND_FIELD: Record<ServiceTrendMetric, keyof Omit<SourceActivity, 'source'>> = {
    amount: 'amount',
    transactions: 'transactions',
    newCustomers: 'newCustomers',
};

const toChartPoints = (
    buckets: ActivityBucket[],
    field: keyof Omit<SourceActivity, 'source'>,
    sources: ApiSource[]
): ChartPoint[] =>
    buckets.map(bucket => ({
        key: bucket.start,
        label: bucket.label,
        fullLabel: bucket.fullLabel,
        value: sumActivity(bucket, field),
        breakdown: sources.map(source => ({
            source,
            value: sourceActivity(bucket, source)?.[field] ?? 0,
        })),
    }));

export const adoptionPoints = (buckets: ActivityBucket[], sources: ApiSource[]) =>
    toChartPoints(buckets, 'totalCustomers', sources);

export const trendPoints = (
    buckets: ActivityBucket[],
    metric: ServiceTrendMetric,
    sources: ApiSource[]
) => toChartPoints(buckets, TREND_FIELD[metric], sources);

export const trendFormatters = (metric: ServiceTrendMetric) =>
    metric === 'amount'
        ? { short: formatCompactINR, exact: formatFullINR }
        : { short: formatCount, exact: formatCount };

export const adoptionSummary = (
    points: ChartPoint[],
    customersOnPeko: number,
    customers: number
) => {
    if (!points.length) return '';
    const first = points[0].value;
    const last = points[points.length - 1].value;
    const rate = `adoption rate now ${adoptionRateText(customers, customersOnPeko)}`;
    if (first === last) return `Steady at ${formatCount(last)} customers · ${rate}`;
    const change = changeBetween(last, first);
    const growth = change.tone === 'up' ? ` (${changeLabel(change)})` : '';
    return `Grew from ${formatCount(first)} to ${formatCount(last)} customers${growth} · ${rate}`;
};

export const trendLabel = (measure: ServiceMeasure, metric: ServiceTrendMetric) => {
    if (metric === 'newCustomers') return 'New customers';
    return metric === 'amount' ? MEASURE_TEXT[measure].amount : MEASURE_TEXT[measure].transactions;
};

const changeVersus = (change: Change, period: ServicePeriod) => {
    const { previous } = PERIOD_TEXT[period];
    if (change.tone === 'none') return '';
    if (change.tone === 'new') return ` (none ${previous})`;
    return ` (${changeLabel(change)} vs ${previous})`;
};

export const trendSummary = (
    buckets: ActivityBucket[],
    measure: ServiceMeasure,
    metric: ServiceTrendMetric,
    period: ServicePeriod
) => {
    if (!buckets.length) return '';
    const field = TREND_FIELD[metric];
    const { short } = trendFormatters(metric);
    const { current, previous } = currentAndPrevious(buckets);
    const now = sumActivity(current, field);
    const changeText = changeVersus(changeBetween(now, sumActivity(previous, field)), period);
    const shownTotal = buckets.reduce((sum, bucket) => sum + sumActivity(bucket, field), 0);
    const { transactionsNoun } = MEASURE_TEXT[measure];
    const lead = `${trendLabel(measure, metric)} ${PERIOD_TEXT[period].current} so far: ${short(now)}${changeText}`;

    if (metric === 'amount') {
        const shownTransactions = buckets.reduce(
            (sum, bucket) => sum + sumActivity(bucket, 'transactions'),
            0
        );
        return `${lead} · ${formatCount(sumActivity(current, 'transactions'))} ${transactionsNoun} · total shown ${short(shownTotal)} from ${formatCount(shownTransactions)} ${transactionsNoun}`;
    }
    return `${lead} · total shown ${short(shownTotal)}`;
};

const CAPTION_TONE: Partial<Record<Change['tone'], CaptionPart['tone']>> = {
    up: 'success',
    new: 'success',
    down: 'danger',
};

export const changeCaption = (
    current: number,
    previous: number,
    period: ServicePeriod
): CaptionPart[] => {
    const text = PERIOD_TEXT[period];
    const change = changeBetween(current, previous);
    if (change.tone === 'none') return [{ text: `None ${text.current} or ${text.previous}` }];
    if (change.tone === 'new') {
        return [{ text: 'New', tone: 'success' }, { text: ` · none ${text.previous}` }];
    }
    return [
        { text: changeLabel(change), tone: CAPTION_TONE[change.tone] },
        { text: ` vs ${text.previous} (` },
        { text: formatCount(previous), strong: true },
        { text: ')' },
    ];
};

const sourceSplitCaption = (
    detail: ServiceDetail,
    field: 'activeCustomers' | 'totalCustomers'
): CaptionPart[] => {
    const sources = visibleSources(detail);
    return sources.flatMap((source, index) => [
        {
            text: formatCount(detail.sources.find(row => row.source === source)?.[field] ?? 0),
            strong: true,
        },
        { text: ` ${source.toLowerCase()}${index < sources.length - 1 ? ' · ' : ''}` },
    ]);
};

export const totalAcrossSources = (
    detail: ServiceDetail,
    field: 'activeCustomers' | 'totalCustomers'
) => detail.sources.reduce((sum, row) => sum + row[field], 0);

export const SERVICE_KPI_KEYS = [
    'activeCustomers',
    'totalCustomers',
    'adoptionRate',
    'newCustomers',
] as const;

export const buildServiceKpis = (detail: ServiceDetail, period: ServicePeriod): KpiItem[] => {
    const totalCustomers = totalAcrossSources(detail, 'totalCustomers');
    const { current, previous } = currentAndPrevious(detail.series[period]);
    const newNow = sumActivity(current, 'newCustomers');

    return [
        {
            key: 'activeCustomers',
            label: 'Active customers',
            info: 'Customers using this service now: a successful order in the last 30 days (services), or an active subscription today (plans and add-ons).',
            value: formatCount(totalAcrossSources(detail, 'activeCustomers')),
            tone: 'brand',
            highlight: true,
            caption: sourceSplitCaption(detail, 'activeCustomers'),
        },
        {
            key: 'totalCustomers',
            label: 'Total customers',
            info: 'Every customer that has used this service at least once (ordered it, or subscribed to it), whether or not they still use it.',
            value: formatCount(totalCustomers),
            tone: 'ink',
            caption: sourceSplitCaption(detail, 'totalCustomers'),
        },
        {
            key: 'adoptionRate',
            label: 'Adoption rate',
            info: 'Share of all Peko customers that have used this service at least once.',
            value: adoptionRateText(totalCustomers, detail.totalCustomersOnPeko),
            tone: 'ink',
            caption: [
                { text: 'of all ' },
                { text: formatCount(detail.totalCustomersOnPeko), strong: true },
                { text: ' customers have used it' },
            ],
        },
        {
            key: 'newCustomers',
            label: `New customers · ${PERIOD_TEXT[period].current}`,
            info: 'Customers that used this service for the first time in the current week, month or year, compared with the one before.',
            value: formatCount(newNow),
            tone: 'ink',
            caption: changeCaption(newNow, sumActivity(previous, 'newCustomers'), period),
        },
    ];
};
