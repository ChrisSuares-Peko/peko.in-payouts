import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { ServiceCustomers } from '../../types';
import {
    customersWindow,
    lastOrderLabel,
    shareLabel,
    topCustomersSummary,
    topShareOfPeriod,
} from '../customers';
import { toServiceCustomers } from '../mappers';
import { toServicePeriod } from '../services';

const customersOf = (amounts: number[], amountInPeriod: number): ServiceCustomers => ({
    id: '46',
    name: 'Electricity Bill',
    measure: 'gmv',
    period: 'month',
    customersInPeriod: 62,
    amountInPeriod,
    customers: amounts.map((amount, index) => ({
        rank: index + 1,
        businessId: String(index + 1),
        name: `Business #${index + 1}`,
        source: 'Direct',
        transactions: 1,
        amount,
        sharePct: 0,
        lastOrder: '2026-10-06',
        status: 'At risk',
    })),
});

describe('top customers text', () => {
    it('names the window each period covers, with Yearly as all time', () => {
        expect(customersWindow('day')).toBe('last 30 days');
        expect(customersWindow('week')).toBe('last 12 weeks');
        expect(customersWindow('month')).toBe('last 12 months');
        expect(customersWindow('year')).toBe('all time');
    });

    it('works out the share of the period the listed customers bring, from amounts', () => {
        expect(
            topShareOfPeriod(customersOf([1909400, 1639534, 1484800, 1216190, 933240], 16799362))
        ).toBe(43);
        expect(topShareOfPeriod(customersOf([], 0))).toBe(0);
    });

    it('words the summary for GMV, for collected and for a single customer', () => {
        expect(topCustomersSummary(customersOf([50, 30], 100), 'Electricity Bill')).toEqual({
            lead: 'Top 2 bring ',
            share: '80%',
            rest: ' of Electricity Bill GMV · ranked by GMV in the selected period',
        });
        const collected = { ...customersOf([25], 100), measure: 'collected' as const };
        expect(topCustomersSummary(collected, 'Payment Links')).toEqual({
            lead: 'Top customer brings ',
            share: '25%',
            rest: ' of the amount collected through Payment Links · ranked by amount collected in the selected period',
        });
    });

    it('rounds shares to whole numbers and never shows a real share as 0%', () => {
        expect(shareLabel(11.4)).toBe('11%');
        expect(shareLabel(0.3)).toBe('<1%');
        expect(shareLabel(0)).toBe('0%');
    });

    it('shows the last order as a short date, with the year once it is not this year', () => {
        const today = dayjs('2026-11-20');
        expect(lastOrderLabel('2026-10-06', today)).toBe('6 Oct');
        expect(lastOrderLabel('2025-12-13', today)).toBe('13 Dec 2025');
    });

    it('reads only the four periods from the URL', () => {
        expect(toServicePeriod('week')).toBe('week');
        expect(toServicePeriod('toString')).toBeUndefined();
        expect(toServicePeriod(null)).toBeUndefined();
    });
});

describe('toServiceCustomers', () => {
    const customer = {
        businessId: '885',
        name: 'Business #885',
        source: 'Direct' as const,
        sharePct: 11.4,
        lastOrder: '2026-09-10',
        status: 'At risk' as const,
    };

    it('ranks the customers in the order received and maps GMV and orders', () => {
        const mapped = toServiceCustomers({
            id: '46',
            name: 'Electricity Bill',
            category: 'Bills & utilities',
            isOffered: true,
            period: 'month',
            measure: 'gmv',
            inPeriod: { customers: 62, gmv: 16799362 },
            customers: [
                { ...customer, orders: 27, gmv: 1909400 },
                { ...customer, businessId: '1312', orders: 22, gmv: 1639534 },
            ],
        });

        expect(mapped).toMatchObject({
            measure: 'gmv',
            customersInPeriod: 62,
            amountInPeriod: 16799362,
        });
        expect(mapped.customers.map(row => [row.rank, row.businessId])).toEqual([
            [1, '885'],
            [2, '1312'],
        ]);
        expect(mapped.customers[0]).toMatchObject({ transactions: 27, amount: 1909400 });
    });

    it('maps collected and payments, and marks a service that is no longer offered', () => {
        const mapped = toServiceCustomers({
            id: '21',
            name: 'Payment Links',
            category: 'Payments & collections',
            isOffered: false,
            period: 'year',
            measure: 'collected',
            inPeriod: { customers: 29, collected: 2581400 },
            customers: [{ ...customer, payments: 12, collected: 900 }],
        });

        expect(mapped).toMatchObject({
            name: 'Payment Links (no longer offered)',
            measure: 'collected',
            amountInPeriod: 2581400,
        });
        expect(mapped.customers[0]).toMatchObject({ rank: 1, transactions: 12, amount: 900 });
    });
});
