import dayjs, { Dayjs } from 'dayjs';

import { formatCompactINR, formatCount, percentOf } from './format';
import {
    cancellationReasonsPlaceholder,
    profileGroupsPreview,
    segmentInsightsPreview,
    segmentsPreview,
} from './mockData';
import { serviceKey } from './services';
import {
    ActivityBucket,
    ApiActivityBucket,
    ApiPerformer,
    ApiPlanRow,
    ApiServiceRow,
    ApiSource,
    CustomerSourceTone,
    CustomersAnalytics,
    CustomersAnalyticsResponse,
    GrowthAnalytics,
    GrowthAnalyticsResponse,
    Performer,
    PerformanceBucket,
    RenewalPeriod,
    RenewalPoint,
    RenewedVsLostBucket,
    SalesMetric,
    SalesPeriod,
    SalesPoint,
    ServiceCustomer,
    ServiceCustomers,
    ServiceCustomersResponse,
    ServiceDetail,
    ServiceDetailResponse,
    ServiceItem,
    ServicePeriod,
    ServicesOverview,
    ServicesOverviewResponse,
    SourceActivity,
    UpcomingRenewalBucket,
} from '../types';

// Turns the others/analytics API numbers into the card, chart and table shapes the components render.

const SOURCE_META: Record<
    ApiSource,
    { key: string; name: string; description: string; tone: CustomerSourceTone }
> = {
    Direct: { key: 'direct', name: 'Direct', description: 'Joined Peko directly', tone: 'brand' },
    Partner: {
        key: 'partners',
        name: 'Partners',
        description: 'Referred by a partner',
        tone: 'ink',
    },
    Reseller: {
        key: 'resellers',
        name: 'Resellers',
        description: 'Referred by a reseller',
        tone: 'neutral',
    },
};

const toPerformer = (performer: ApiPerformer): Performer => ({
    key: `${performer.rank}-${performer.name}`,
    name: performer.name,
    businesses: performer.businesses,
    sales: performer.sales,
});

export const toGrowthAnalytics = (response: GrowthAnalyticsResponse): GrowthAnalytics => {
    const { totalCustomers, totalSales, netRevenue, activeSubscribers } = response;

    return {
        kpis: [
            {
                key: 'totalCustomers',
                label: 'Total customers',
                info: 'All businesses registered on Peko, split into companies and freelancers/influencers.',
                value: formatCount(totalCustomers.customers),
                tone: 'brand',
                highlight: true,
                caption: [
                    { text: formatCount(totalCustomers.companies), strong: true },
                    { text: ' companies · ' },
                    { text: formatCount(totalCustomers.freelancers), strong: true },
                    { text: ' freelancers / influencers' },
                ],
            },
            {
                key: 'totalSales',
                label: 'Total GMV',
                info: "Value of all successful orders placed on Peko, including orders by a company's sub-users. Failed, pending, cancelled and refunded orders are not counted.",
                value: formatCompactINR(totalSales.totalSales),
                tone: 'ink',
                caption: [{ text: 'Value of all orders placed on Peko' }],
            },
            {
                key: 'netRevenue',
                label: 'Net revenue',
                info: "Subscription fees received from businesses, including tax. Commission on orders isn't included yet; it will be added once the accounting platform is live.",
                value: formatCompactINR(netRevenue),
                tone: 'ink',
                caption: [{ text: 'Subscription fees Peko earns, including tax' }],
            },
            {
                key: 'activeSubscribers',
                label: 'Active subscribers',
                info: "Businesses with at least one active plan that hasn't ended, including free plans. Paying = on a paid plan (not Basic or Freelancer).",
                value: formatCount(activeSubscribers.activeSubscribers),
                tone: 'brand',
                highlight: true,
                caption: [
                    { text: formatCount(activeSubscribers.paying), strong: true },
                    { text: ' paying · ' },
                    { text: formatCount(activeSubscribers.freeOnly), strong: true },
                    { text: ' on free plans only' },
                ],
            },
        ],
        signupSources: response.signupSources.map(({ source, signedUp, usingPeko }) => ({
            key: SOURCE_META[source].key,
            name: SOURCE_META[source].name,
            description: SOURCE_META[source].description,
            signedUp,
            usingPeko,
        })),
        plans: response.plans.map(({ source, freeBasic, pekoGo, pekoPlus, total }) => ({
            key: source === 'Total' ? 'total' : SOURCE_META[source].key,
            source: source === 'Total' ? 'Total' : SOURCE_META[source].name,
            free: freeBasic,
            go: pekoGo,
            plus: pekoPlus,
            total,
            isTotal: source === 'Total',
        })),
        topPartners: response.topPartners.map(toPerformer),
        topResellers: response.topResellers.map(toPerformer),
    };
};

const NO_RENEWALS_DUE = 'No renewals due in the last 30 days';

// issueType is stored as typed by the support form, sometimes lower case ("transaction").
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const toCustomersAnalytics = (response: CustomersAnalyticsResponse): CustomersAnalytics => {
    const { renewalRate, dueForRenewal, support, completeness } = response;
    // Rates come from the counts so they follow the dashboard's one-decimal rule.
    const noneDue = renewalRate.decided === 0;

    return {
        sources: response.activeCustomers.map(({ source, activeCustomers }) => ({
            key: SOURCE_META[source].key,
            label: SOURCE_META[source].name,
            count: activeCustomers,
            tone: SOURCE_META[source].tone,
        })),
        kpis: [
            {
                key: 'renewalRate',
                label: 'Renewal rate · last 30 days',
                info: 'Of the paid subscriptions due in the last 30 days, the share that renewed or upgraded.',
                value: `${percentOf(renewalRate.retained, renewalRate.decided)}%`,
                tone: 'success',
                caption: [
                    { text: formatCount(renewalRate.retained), strong: true },
                    { text: ' of ' },
                    { text: formatCount(renewalRate.decided), strong: true },
                    { text: ' due were renewed' },
                ],
                emptyText: noneDue ? NO_RENEWALS_DUE : undefined,
            },
            {
                key: 'churnRate',
                label: 'Churn rate · last 30 days',
                info: 'Of the paid subscriptions due in the last 30 days, the share that expired or were cancelled without renewing.',
                value: `${percentOf(renewalRate.lost, renewalRate.decided)}%`,
                tone: 'brand',
                highlight: true,
                caption: [
                    { text: formatCount(renewalRate.lost), strong: true },
                    { text: ' customers lost' },
                ],
                emptyText: noneDue ? NO_RENEWALS_DUE : undefined,
            },
            {
                key: 'dueForRenewal',
                label: 'Due for renewal · next 30 days',
                info: 'Paid subscriptions renewing in the next 30 days, and how many have already cancelled.',
                value: formatCount(dueForRenewal.dueNext30),
                tone: 'ink',
                caption: [
                    { text: formatCount(dueForRenewal.setToRenew), strong: true },
                    { text: ' set to renew · ' },
                    { text: formatCount(dueForRenewal.alreadyCancelled), strong: true },
                    { text: ' already cancelled' },
                ],
            },
            {
                key: 'renewalValue',
                label: 'Renewal value · next 30 days',
                info: 'Amount expected from renewals in the next 30 days, including tax. “At risk” is the amount from customers who have already cancelled.',
                value: formatCompactINR(dueForRenewal.renewalValue),
                tone: 'ink',
                caption: [
                    { text: 'Including tax · ' },
                    { text: formatCompactINR(dueForRenewal.atRisk), strong: true },
                    { text: ' at risk from cancellations' },
                ],
            },
        ],
        cancellationReasons: cancellationReasonsPlaceholder,
        timeBeforeLeaving: response.timeBeforeLeaving.map(({ key, label, lostSubscriptions }) => ({
            key,
            label,
            value: lostSubscriptions,
        })),
        averageRating: response.averageRating,
        support: {
            total: support.ticketsRaised,
            open: support.stillOpen,
            closed: support.closed,
        },
        supportIssues: response.supportIssues.map(({ issue, tickets }) => ({
            key: issue,
            label: capitalise(issue),
            value: tickets,
        })),
        profileGroups: profileGroupsPreview,
        segmentInsights: segmentInsightsPreview,
        segments: segmentsPreview,
        completeness: {
            location: completeness.state,
            size: completeness.size,
            lineOfBusiness: completeness.industry,
        },
    };
};

const quarterOf = (date: Dayjs) => Math.floor(date.month() / 3) + 1;

const PERIOD_LABELS: Record<
    SalesPeriod | ServicePeriod,
    (start: Dayjs, end: Dayjs) => [string, string]
> = {
    day: start => [start.format('D MMM'), start.format('D MMMM YYYY')],
    week: (start, end) => [
        start.format('D MMM'),
        `${start.format('D MMM')} – ${end.format('D MMM YYYY')}`,
    ],
    month: start => [start.format('MMM YY'), start.format('MMMM YYYY')],
    quarter: start => [
        `Q${quarterOf(start)} ${start.format('YY')}`,
        `Q${quarterOf(start)} ${start.format('YYYY')}`,
    ],
    year: start => [start.format('YYYY'), start.format('YYYY')],
};

// An all-zero range shows the "No data for this view yet" state instead of a row of empty bars.
export const toSalesSeries = (
    buckets: PerformanceBucket[],
    metric: SalesMetric,
    period: SalesPeriod
): SalesPoint[] => {
    if (buckets.every(bucket => !bucket[metric])) return [];
    return buckets.map(bucket => {
        const [label, fullLabel] = PERIOD_LABELS[period](dayjs(bucket.start), dayjs(bucket.end));
        return { label, fullLabel, value: bucket[metric] };
    });
};

const renewalLabel = (periodKey: string, period: RenewalPeriod) =>
    dayjs(periodKey).format(period === 'day' ? 'D MMM' : 'MMM YY');

// Upcoming reuses the same two bars: set to renew in the renewed slot, leaving in the lost slot.
export const toRenewalSeries = (
    buckets: (RenewedVsLostBucket | UpcomingRenewalBucket)[],
    period: RenewalPeriod
): RenewalPoint[] => {
    const points = buckets.map(bucket => ({
        label: renewalLabel(bucket.period, period),
        renewed: 'renewed' in bucket ? bucket.renewed : bucket.setToRenew,
        lost: 'lost' in bucket ? bucket.lost : bucket.leaving,
    }));
    return points.every(point => !point.renewed && !point.lost) ? [] : points;
};

const PLAN_TYPES = {
    plan: { category: 'Plan', typeLabel: 'plan' },
    addon: { category: 'Add-on', typeLabel: 'add-on' },
} as const;

const withAmountRank = (items: Omit<ServiceItem, 'amountRank'>[]): ServiceItem[] =>
    [...items]
        .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))
        .map((item, index) => ({ ...item, amountRank: index + 1 }));

const serviceName = (name: string, isOffered: boolean) =>
    isOffered ? name : `${name} (no longer offered)`;

const serviceAmounts = (row: ApiServiceRow) =>
    row.measure === 'collected'
        ? {
              amount: row.collected,
              transactions: row.payments,
              amountThisMonth: row.collectedThisMonth,
              amountPreviousMonth: row.collectedPreviousMonth,
          }
        : {
              amount: row.gmv,
              transactions: row.orders,
              amountThisMonth: row.gmvThisMonth,
              amountPreviousMonth: row.gmvPreviousMonth,
          };

const toServiceItem = (row: ApiServiceRow): Omit<ServiceItem, 'amountRank'> => ({
    kind: 'service',
    id: row.id,
    key: serviceKey({ kind: 'service', id: row.id }),
    name: serviceName(row.name, row.isOffered),
    category: row.category,
    typeLabel: 'service',
    measure: row.measure,
    ...serviceAmounts(row),
    totalCustomers: row.totalCustomers,
    activeCustomers: row.activeCustomers,
    activeCustomersPrevious: row.activeCustomersPrevious,
    newCustomersThisMonth: row.newCustomersThisMonth,
    newCustomersPreviousMonth: row.newCustomersPreviousMonth,
});

const toPlanItem = (row: ApiPlanRow): Omit<ServiceItem, 'amountRank'> => ({
    kind: 'plan',
    id: row.id,
    key: serviceKey({ kind: 'plan', id: row.id }),
    name: row.name,
    ...PLAN_TYPES[row.type],
    measure: 'subscriptionRevenue',
    amount: row.subscriptionRevenue,
    transactions: row.subscriptions,
    totalCustomers: row.totalCustomers,
    activeCustomers: row.activeCustomers,
    activeCustomersPrevious: row.activeCustomersPrevious,
    amountThisMonth: row.subscriptionRevenueThisMonth,
    amountPreviousMonth: row.subscriptionRevenuePreviousMonth,
    newCustomersThisMonth: row.newCustomersThisMonth,
    newCustomersPreviousMonth: row.newCustomersPreviousMonth,
});

export const toServicesOverview = (response: ServicesOverviewResponse): ServicesOverview => ({
    totalCustomersOnPeko: response.totalCustomersOnPeko,
    services: withAmountRank(response.services.map(toServiceItem)),
    plans: withAmountRank(response.plans.map(toPlanItem)),
});

const SERVICE_PERIODS: ServicePeriod[] = ['day', 'week', 'month', 'year'];

const toActivitySeries = <T>(
    series: Record<ServicePeriod, ApiActivityBucket<T>[]>,
    toActivity: (row: T) => SourceActivity
) =>
    Object.fromEntries(
        SERVICE_PERIODS.map(period => [
            period,
            series[period].map((bucket): ActivityBucket => {
                const [label, fullLabel] = PERIOD_LABELS[period](
                    dayjs(bucket.start),
                    dayjs(bucket.end)
                );
                return {
                    start: bucket.start,
                    label,
                    fullLabel,
                    sources: bucket.sources.map(toActivity),
                };
            }),
        ])
    ) as Record<ServicePeriod, ActivityBucket[]>;

export const toServiceDetail = (response: ServiceDetailResponse): ServiceDetail => {
    const base = {
        id: response.id,
        key: serviceKey(response),
        name: response.name,
        totalCustomersOnPeko: response.totalCustomersOnPeko,
        sources: response.sources,
    };

    if (response.kind === 'service') {
        const service = {
            ...base,
            kind: 'service' as const,
            name: serviceName(response.name, response.isOffered),
            category: response.category,
            typeLabel: 'service' as const,
        };
        if (response.measure === 'collected') {
            return {
                ...service,
                measure: 'collected',
                series: toActivitySeries(response.series, row => ({
                    source: row.source,
                    newCustomers: row.newCustomers,
                    totalCustomers: row.totalCustomers,
                    transactions: row.payments,
                    amount: row.collected,
                })),
            };
        }
        return {
            ...service,
            measure: 'gmv',
            series: toActivitySeries(response.series, row => ({
                source: row.source,
                newCustomers: row.newCustomers,
                totalCustomers: row.totalCustomers,
                transactions: row.orders,
                amount: row.gmv,
            })),
        };
    }

    return {
        ...base,
        kind: 'plan',
        ...PLAN_TYPES[response.type],
        measure: 'subscriptionRevenue',
        series: toActivitySeries(response.series, row => ({
            source: row.source,
            newCustomers: row.newCustomers,
            totalCustomers: row.totalCustomers,
            transactions: row.subscriptions,
            amount: row.subscriptionRevenue,
        })),
    };
};

const withRank = (customers: Omit<ServiceCustomer, 'rank'>[]): ServiceCustomer[] =>
    customers.map((customer, index) => ({ ...customer, rank: index + 1 }));

export const toServiceCustomers = (response: ServiceCustomersResponse): ServiceCustomers => {
    const base = {
        id: response.id,
        name: serviceName(response.name, response.isOffered),
        period: response.period,
        customersInPeriod: response.inPeriod.customers,
    };

    if (response.measure === 'collected') {
        return {
            ...base,
            measure: 'collected',
            amountInPeriod: response.inPeriod.collected,
            customers: withRank(
                response.customers.map(({ payments, collected, ...customer }) => ({
                    ...customer,
                    transactions: payments,
                    amount: collected,
                }))
            ),
        };
    }

    return {
        ...base,
        measure: 'gmv',
        amountInPeriod: response.inPeriod.gmv,
        customers: withRank(
            response.customers.map(({ orders, gmv, ...customer }) => ({
                ...customer,
                transactions: orders,
                amount: gmv,
            }))
        ),
    };
};
