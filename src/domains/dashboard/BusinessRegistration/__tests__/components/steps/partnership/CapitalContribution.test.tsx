import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import CapitalContribution from '../../../../components/steps/partnership/CapitalContribution';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const partners = (n: number) => Array.from({ length: n }, (_, i) => ({ firstName: `P${i + 1}` }));
const rowFor = (name: string) => screen.getByText(name).closest('.border-t') as HTMLElement;
const totalRow = () => screen.getByText('Total').closest('.border-t') as HTMLElement;

const setup = (total: string, amounts: string[]) =>
    renderWithFormik(<CapitalContribution />, {
        entityType: EntityType.PARTNERSHIP,
        partners: partners(amounts.length),
        totalContribution: total,
        contribution: amounts.map(amount => ({ amount })),
    });

const savedShares = (values: Record<string, any>) =>
    values.contribution.map((c: { profitShare?: string }) => c.profitShare);

describe('CapitalContribution (Partnership)', () => {
    it('rounds equal thirds with largest remainder so profit share totals exactly 100', async () => {
        const { values } = setup('300', ['100', '100', '100']);
        expect(within(rowFor('P1')).getByText('34%')).toBeInTheDocument();
        expect(within(rowFor('P2')).getByText('33%')).toBeInTheDocument();
        expect(within(rowFor('P3')).getByText('33%')).toBeInTheDocument();
        expect(within(totalRow()).getByText('100%')).toBeInTheDocument();
        await waitFor(() => expect(savedShares(values())).toEqual(['34', '33', '33']));
    });

    it('gives the extra point to the partner with the largest fractional part', async () => {
        // 1/7 = 14.29, 2/7 = 28.57, 4/7 = 57.14 → floors 14/28/57 = 99, +1 to 28.57
        const { values } = setup('7', ['1', '2', '4']);
        await waitFor(() => expect(savedShares(values())).toEqual(['14', '29', '57']));
        expect(within(totalRow()).getByText('100%')).toBeInTheDocument();
    });

    it('does not inflate shares when contributions fall short of the total', async () => {
        const { values } = setup('1000', ['500', '250']);
        await waitFor(() => expect(savedShares(values())).toEqual(['50', '25']));
        expect(within(totalRow()).getByText('75%')).toBeInTheDocument();
        // Amount mismatch is flagged (red), not green.
        expect(within(totalRow()).getByText(/₹750/).className).toContain('!text-[#ef4444]');
    });

    it('marks the totals green when contributions add up to the total capital', () => {
        setup('1000', ['600', '400']);
        const amount = within(totalRow()).getByText(/₹1,000 \/ ₹1,000/);
        expect(amount.className).toContain('!text-[#16a34a]');
    });

    it('shows 0% and persists nothing while no total is entered', () => {
        const { values } = setup('', ['500', '500']);
        expect(within(rowFor('P1')).getByText('0%')).toBeInTheDocument();
        expect(savedShares(values())).toEqual([undefined, undefined]);
    });

    it('recomputes and persists shares when an amount changes', async () => {
        const { values, formik } = setup('1000', ['500', '500']);
        await waitFor(() => expect(savedShares(values())).toEqual(['50', '50']));
        await act(async () => {
            await formik().setFieldValue('contribution.0.amount', '800');
        });
        await waitFor(() => expect(savedShares(values())).toEqual(['80', '50']));
    });
});
