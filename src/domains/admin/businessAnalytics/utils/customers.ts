import dayjs, { Dayjs } from 'dayjs';

import { PERIOD_TEXT } from './services';
import { CustomerMeasure, ServiceCustomers, ServicePeriod } from '../types';

const MEASURE_PHRASE: Record<
    CustomerMeasure,
    { share: (service: string) => string; rank: string }
> = {
    gmv: { share: service => `of ${service} GMV`, rank: 'GMV' },
    collected: {
        share: service => `of the amount collected through ${service}`,
        rank: 'amount collected',
    },
};

export const customersWindow = (period: ServicePeriod) =>
    period === 'year' ? 'all time' : PERIOD_TEXT[period].range;

export const rankedByText = (measure: CustomerMeasure) => MEASURE_PHRASE[measure].rank;

export const topShareOfPeriod = ({ customers, amountInPeriod }: ServiceCustomers) => {
    if (!amountInPeriod) return 0;
    const shown = customers.reduce((sum, customer) => sum + customer.amount, 0);
    return Math.round((shown / amountInPeriod) * 100);
};

export const topCustomersSummary = (data: ServiceCustomers, service: string) => ({
    lead:
        data.customers.length === 1
            ? 'Top customer brings '
            : `Top ${data.customers.length} bring `,
    share: `${topShareOfPeriod(data)}%`,
    rest: ` ${MEASURE_PHRASE[data.measure].share(service)} · ranked by ${rankedByText(data.measure)} in the selected period`,
});

export const shareLabel = (sharePct: number) => {
    const rounded = Math.round(sharePct);
    return rounded === 0 && sharePct > 0 ? '<1%' : `${rounded}%`;
};

export const lastOrderLabel = (date: string, today: Dayjs = dayjs()) => {
    const day = dayjs(date);
    return day.isSame(today, 'year') ? day.format('D MMM') : day.format('D MMM YYYY');
};
