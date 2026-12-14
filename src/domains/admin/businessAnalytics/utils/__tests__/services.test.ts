import { describe, expect, it } from 'vitest';

import {
    ActivityBucket,
    ApiSource,
    ServiceDetail,
    ServiceDetailResponse,
    ServiceItem,
    ServicesOverviewResponse,
} from '../../types';
import { toServiceDetail, toServicesOverview } from '../mappers';
import {
    adoptionPoints,
    adoptionRateText,
    adoptionSummary,
    buildServiceKpis,
    changeBetween,
    changeCaption,
    changeLabel,
    changeSortValue,
    groupBySearchLabel,
    matchesName,
    matchesNameOrCategory,
    rankChange,
    rankServices,
    resolveSelection,
    trendPoints,
    trendSummary,
    visibleSources,
} from '../services';

const item = (overrides: Partial<ServiceItem>): ServiceItem => ({
    kind: 'service',
    id: '1',
    key: 'service:1',
    name: 'Service',
    category: 'Travel',
    typeLabel: 'service',
    measure: 'gmv',
    amount: 0,
    transactions: 0,
    totalCustomers: 0,
    activeCustomers: 0,
    activeCustomersPrevious: 0,
    amountThisMonth: 0,
    amountPreviousMonth: 0,
    newCustomersThisMonth: 0,
    newCustomersPreviousMonth: 0,
    amountRank: 1,
    ...overrides,
});

const bucket = (
    start: string,
    label: string,
    rows: Partial<Record<ApiSource, Partial<ActivityBucket['sources'][number]>>>
): ActivityBucket => ({
    start,
    label,
    fullLabel: label,
    sources: (['Direct', 'Partner', 'Reseller'] as ApiSource[]).map(source => ({
        source,
        newCustomers: 0,
        transactions: 0,
        amount: 0,
        totalCustomers: 0,
        ...rows[source],
    })),
});

const electricityDetail = (): ServiceDetail => {
    const month = [
        bucket('2025-11-01', 'Nov 25', {
            Direct: { totalCustomers: 20 },
            Partner: { totalCustomers: 5 },
        }),
        bucket('2026-09-01', 'Sep 26', {
            Direct: { newCustomers: 7, transactions: 20, amount: 1900000, totalCustomers: 60 },
            Partner: { newCustomers: 8, transactions: 12, amount: 1010000, totalCustomers: 11 },
        }),
        bucket('2026-10-01', 'Oct 26', {
            Direct: { newCustomers: 6, transactions: 17, amount: 1150000, totalCustomers: 66 },
            Partner: { newCustomers: 7, transactions: 11, amount: 900000, totalCustomers: 18 },
        }),
    ];
    return {
        kind: 'service',
        id: '46',
        key: 'service:46',
        name: 'Electricity Bill',
        category: 'Bills & utilities',
        typeLabel: 'service',
        measure: 'gmv',
        totalCustomersOnPeko: 1212,
        sources: [
            { source: 'Direct', totalCustomers: 66, activeCustomers: 11 },
            { source: 'Partner', totalCustomers: 18, activeCustomers: 15 },
            { source: 'Reseller', totalCustomers: 0, activeCustomers: 0 },
        ],
        series: { day: month, week: month, month, year: month },
    };
};

describe('changeBetween', () => {
    it('rounds the change against the previous period and points it up or down', () => {
        expect(changeBetween(2050000, 2910000)).toEqual({ tone: 'down', text: '30%' });
        expect(changeBetween(142, 100)).toEqual({ tone: 'up', text: '42%' });
        expect(changeBetween(100, 100)).toEqual({ tone: 'flat', text: '0%' });
    });

    it('shows New when there was nothing before, and a dash when there is nothing either side', () => {
        expect(changeBetween(5, 0)).toEqual({ tone: 'new', text: 'New' });
        expect(changeBetween(0, 0)).toEqual({ tone: 'none', text: '–' });
    });

    it('labels the change with its arrow', () => {
        expect(changeLabel(changeBetween(1, 2))).toBe('▼ 50%');
        expect(changeLabel(changeBetween(2, 1))).toBe('▲ 100%');
        expect(changeLabel(changeBetween(0, 0))).toBe('–');
    });

    it('sorts New above every growth and the dash below every fall', () => {
        const values = [
            changeSortValue(1, 0),
            changeSortValue(0, 0),
            changeSortValue(300, 100),
            changeSortValue(50, 100),
        ];
        expect([...values].sort((a, b) => b - a)).toEqual([
            values[0],
            values[2],
            values[3],
            values[1],
        ]);
    });
});

describe('ranking and search', () => {
    const services = [
        item({ key: 'b', name: 'Broadband Bill', amount: 300, activeCustomers: 8 }),
        item({ key: 'a', name: 'Air Ticket', amount: 300, activeCustomers: 29 }),
        item({ key: 'e', name: 'Electricity Bill', amount: 900, activeCustomers: 8 }),
        item({ key: 'z', name: 'Zero', category: 'Bills & utilities', amount: 0 }),
    ];

    it('ranks by the chosen measure, then by GMV, then by name A–Z', () => {
        expect(rankServices(services, 'amount').map(entry => entry.item.key)).toEqual([
            'e',
            'a',
            'b',
            'z',
        ]);
        expect(rankServices(services, 'activeCustomers').map(entry => entry.item.key)).toEqual([
            'a',
            'e',
            'b',
            'z',
        ]);
        expect(rankServices(services, 'amount')[0].rank).toBe(1);
    });

    it('compares active customers with 30 days before and the rest with the month before', () => {
        const row = item({
            activeCustomers: 6,
            activeCustomersPrevious: 4,
            amountThisMonth: 50,
            amountPreviousMonth: 100,
            newCustomersThisMonth: 3,
            newCustomersPreviousMonth: 0,
        });
        expect(rankChange(row, 'activeCustomers')).toEqual({ tone: 'up', text: '50%' });
        expect(rankChange(row, 'amount')).toEqual({ tone: 'down', text: '50%' });
        expect(rankChange(row, 'newCustomers')).toEqual({ tone: 'new', text: 'New' });
    });

    it('matches the list search on name or category, and the detail search on name only', () => {
        expect(matchesNameOrCategory(services[3], ' bills ')).toBe(true);
        expect(matchesName(services[3], 'bills')).toBe(false);
        expect(matchesName(services[2], 'ELECTRIC')).toBe(true);
    });

    it('groups search results by category, with plans and add-ons together', () => {
        const groups = groupBySearchLabel([
            item({ key: 's1', category: 'Travel' }),
            item({ key: 'p1', kind: 'plan', category: 'Plan' }),
            item({ key: 's2', category: 'Travel' }),
            item({ key: 'p2', kind: 'plan', category: 'Add-on' }),
        ]);
        expect(groups.map(group => [group.label, group.items.map(entry => entry.key)])).toEqual([
            ['Travel', ['s1', 's2']],
            ['Plans & add-ons', ['p1', 'p2']],
        ]);
    });
});

describe('resolveSelection', () => {
    const overview = {
        totalCustomersOnPeko: 10,
        services: [item({ id: '46', key: 'service:46' }), item({ id: '45', key: 'service:45' })],
        plans: [item({ kind: 'plan', id: 'Peko+', key: 'plan:Peko+' })],
    };

    it('opens the requested service or plan', () => {
        expect(resolveSelection(overview, { kind: 'plan', id: 'Peko+' })?.key).toBe('plan:Peko+');
        expect(resolveSelection(overview, { kind: 'service', id: '45' })?.key).toBe('service:45');
    });

    it('falls back to the top service when nothing or something unknown is requested', () => {
        expect(resolveSelection(overview, undefined)?.key).toBe('service:46');
        expect(resolveSelection(overview, { kind: 'service', id: 'Peko+' })?.key).toBe(
            'service:46'
        );
        expect(resolveSelection(undefined, undefined)).toBeUndefined();
    });
});

describe('service performance', () => {
    it('shows adoption as a share of all Peko customers, to one decimal', () => {
        expect(adoptionRateText(84, 1212)).toBe('6.9%');
        expect(adoptionRateText(0, 0)).toBe('–');
    });

    it('builds the four cards with the direct · partner split and the change in new customers', () => {
        const [active, total, adoption, fresh] = buildServiceKpis(electricityDetail(), 'month');

        expect(active).toMatchObject({ label: 'Active customers', value: '26', highlight: true });
        expect(active.caption.map(part => part.text).join('')).toBe('11 direct · 15 partner');
        expect(total).toMatchObject({ value: '84' });
        expect(total.caption.map(part => part.text).join('')).toBe('66 direct · 18 partner');
        expect(adoption).toMatchObject({ value: '6.9%' });
        expect(adoption.caption.map(part => part.text).join('')).toBe(
            'of all 1,212 customers have used it'
        );
        expect(fresh).toMatchObject({ label: 'New customers · this month', value: '13' });
        expect(fresh.caption.map(part => part.text).join('')).toBe(
            '▼ 13% vs the month before (15)'
        );
        expect(fresh.caption[0].tone).toBe('danger');
    });

    it('words the new customers card and its change as today against yesterday on the daily view', () => {
        const fresh = buildServiceKpis(electricityDetail(), 'day')[3];

        expect(fresh.label).toBe('New customers · today');
        expect(fresh.caption.map(part => part.text).join('')).toBe('▼ 13% vs yesterday (15)');
        expect(
            changeCaption(0, 0, 'day')
                .map(part => part.text)
                .join('')
        ).toBe('None today or yesterday');
        expect(
            changeCaption(2, 0, 'week')
                .map(part => part.text)
                .join('')
        ).toBe('New · none the week before');
    });

    it('hides resellers until a service has any', () => {
        const detail = electricityDetail();
        expect(visibleSources(detail)).toEqual(['Direct', 'Partner']);
        detail.sources[2].totalCustomers = 1;
        expect(visibleSources(detail)).toEqual(['Direct', 'Partner', 'Reseller']);
    });

    it('summarises adoption growth from the first to the last bar', () => {
        const detail = electricityDetail();
        const points = adoptionPoints(detail.series.month, visibleSources(detail));

        expect(points.map(point => point.value)).toEqual([25, 71, 84]);
        expect(points[2].breakdown).toEqual([
            { source: 'Direct', value: 66 },
            { source: 'Partner', value: 18 },
        ]);
        expect(adoptionSummary(points, 1212, 84)).toBe(
            'Grew from 25 to 84 customers (▲ 236%) · adoption rate now 6.9%'
        );
    });

    it('summarises the latest period of GMV and the total shown', () => {
        const detail = electricityDetail();

        expect(trendSummary(detail.series.month, 'gmv', 'amount', 'month')).toBe(
            'GMV this month so far: ₹20.5 L (▼ 30% vs the month before) · 28 orders · total shown ₹49.6 L from 60 orders'
        );
        expect(
            trendSummary(detail.series.month, 'subscriptionRevenue', 'transactions', 'year')
        ).toBe('Subscriptions this year so far: 28 (▼ 12% vs the year before) · total shown 60');
        expect(trendSummary(detail.series.day, 'collected', 'amount', 'day')).toBe(
            'Collected today so far: ₹20.5 L (▼ 30% vs yesterday) · 28 payments · total shown ₹49.6 L from 60 payments'
        );
        expect(trendPoints(detail.series.month, 'newCustomers', ['Direct']).at(-1)).toMatchObject({
            value: 13,
            breakdown: [{ source: 'Direct', value: 6 }],
        });
    });
});

describe('services mappers', () => {
    const overviewResponse: ServicesOverviewResponse = {
        totalCustomersOnPeko: 1212,
        services: [
            {
                id: '45',
                name: 'Mobile Postpaid',
                category: 'Bills & utilities',
                measure: 'gmv',
                isOffered: true,
                gmv: 100,
                orders: 1,
                totalCustomers: 1,
                activeCustomers: 1,
                activeCustomersPrevious: 0,
                gmvThisMonth: 0,
                gmvPreviousMonth: 0,
                newCustomersThisMonth: 0,
                newCustomersPreviousMonth: 0,
            },
            {
                id: '46',
                name: 'Electricity Bill',
                category: 'Bills & utilities',
                measure: 'gmv',
                isOffered: true,
                gmv: 900,
                orders: 3,
                totalCustomers: 2,
                activeCustomers: 2,
                activeCustomersPrevious: 1,
                gmvThisMonth: 10,
                gmvPreviousMonth: 20,
                newCustomersThisMonth: 1,
                newCustomersPreviousMonth: 1,
            },
            {
                id: '21',
                name: 'Payment Links',
                category: 'Payments & collections',
                measure: 'collected',
                isOffered: true,
                collected: 500,
                payments: 7,
                totalCustomers: 3,
                activeCustomers: 1,
                activeCustomersPrevious: 0,
                collectedThisMonth: 40,
                collectedPreviousMonth: 30,
                newCustomersThisMonth: 0,
                newCustomersPreviousMonth: 0,
            },
            {
                id: '35',
                name: 'Gift Cards',
                category: 'Gift cards & rewards',
                measure: 'gmv',
                isOffered: false,
                gmv: 50,
                orders: 1,
                totalCustomers: 1,
                activeCustomers: 0,
                activeCustomersPrevious: 0,
                gmvThisMonth: 0,
                gmvPreviousMonth: 0,
                newCustomersThisMonth: 0,
                newCustomersPreviousMonth: 0,
            },
        ],
        plans: [
            {
                id: 'Payroll',
                name: 'Payroll',
                type: 'addon',
                subscriptionRevenue: 162465,
                subscriptions: 188,
                totalCustomers: 82,
                activeCustomers: 33,
                activeCustomersPrevious: 32,
                subscriptionRevenueThisMonth: 1,
                subscriptionRevenuePreviousMonth: 2,
                newCustomersThisMonth: 3,
                newCustomersPreviousMonth: 4,
            },
        ],
    };

    it('ranks every list by GMV or subscription revenue and names plan types', () => {
        const overview = toServicesOverview(overviewResponse);

        expect(overview.services.map(entry => [entry.key, entry.amountRank])).toEqual([
            ['service:46', 1],
            ['service:21', 2],
            ['service:45', 3],
            ['service:35', 4],
        ]);
        expect(overview.services[0]).toMatchObject({
            measure: 'gmv',
            amount: 900,
            transactions: 3,
            amountThisMonth: 10,
            amountPreviousMonth: 20,
        });
        expect(overview.plans[0]).toMatchObject({
            key: 'plan:Payroll',
            category: 'Add-on',
            typeLabel: 'add-on',
            measure: 'subscriptionRevenue',
            amount: 162465,
            transactions: 188,
        });
    });

    it('keeps payment links as collected and payments, and marks switched-off services', () => {
        const overview = toServicesOverview(overviewResponse);

        expect(overview.services[1]).toMatchObject({
            name: 'Payment Links',
            measure: 'collected',
            amount: 500,
            transactions: 7,
            amountThisMonth: 40,
            amountPreviousMonth: 30,
        });
        expect(overview.services[3].name).toBe('Gift Cards (no longer offered)');
    });

    it('maps the collected measures of a payment service and its daily buckets', () => {
        const detail = toServiceDetail({
            kind: 'service',
            id: '21',
            name: 'Payment Links',
            category: 'Payments & collections',
            measure: 'collected',
            isOffered: false,
            totalCustomersOnPeko: 1212,
            sources: [{ source: 'Direct', totalCustomers: 1, activeCustomers: 1 }],
            series: {
                day: [
                    {
                        start: '2026-10-22',
                        end: '2026-10-22',
                        sources: [
                            {
                                source: 'Direct',
                                newCustomers: 1,
                                payments: 2,
                                collected: 900,
                                totalCustomers: 1,
                            },
                        ],
                    },
                ],
                week: [],
                month: [],
                year: [],
            },
        });

        expect(detail).toMatchObject({
            name: 'Payment Links (no longer offered)',
            measure: 'collected',
            category: 'Payments & collections',
        });
        expect(detail.series.day[0]).toMatchObject({
            label: '22 Oct',
            fullLabel: '22 October 2026',
            sources: [{ source: 'Direct', transactions: 2, amount: 900 }],
        });
    });

    it('labels each period and maps plan measures onto the shared shape', () => {
        const response: ServiceDetailResponse = {
            kind: 'plan',
            id: 'Peko+',
            name: 'Peko+',
            type: 'plan',
            totalCustomersOnPeko: 1212,
            sources: [{ source: 'Direct', totalCustomers: 1, activeCustomers: 1 }],
            series: {
                day: [{ start: '2026-10-22', end: '2026-10-22', sources: [] }],
                week: [
                    {
                        start: '2026-10-19',
                        end: '2026-10-25',
                        sources: [
                            {
                                source: 'Direct',
                                newCustomers: 1,
                                subscriptions: 2,
                                subscriptionRevenue: 1180,
                                totalCustomers: 1,
                            },
                        ],
                    },
                ],
                month: [{ start: '2026-10-01', end: '2026-10-31', sources: [] }],
                year: [{ start: '2026-01-01', end: '2026-12-31', sources: [] }],
            },
        };
        const detail = toServiceDetail(response);

        expect(detail).toMatchObject({
            key: 'plan:Peko+',
            category: 'Plan',
            typeLabel: 'plan',
            measure: 'subscriptionRevenue',
        });
        expect(detail.series.week[0]).toMatchObject({
            label: '19 Oct',
            fullLabel: '19 Oct – 25 Oct 2026',
            sources: [
                {
                    source: 'Direct',
                    transactions: 2,
                    amount: 1180,
                    newCustomers: 1,
                    totalCustomers: 1,
                },
            ],
        });
        expect(detail.series.month[0]).toMatchObject({
            label: 'Oct 26',
            fullLabel: 'October 2026',
        });
        expect(detail.series.year[0]).toMatchObject({ label: '2026', fullLabel: '2026' });
    });
});
