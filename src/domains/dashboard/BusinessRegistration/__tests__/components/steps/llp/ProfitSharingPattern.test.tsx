import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ProfitSharingPattern from '../../../../components/steps/llp/ProfitSharingPattern';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const partners = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ firstName: `P${i + 1}`, lastName: 'Kumar' }));

const rowFor = (name: string) => screen.getByText(name).closest('.border-t') as HTMLElement;

describe('ProfitSharingPattern (LLP)', () => {
    it('shows each partner share as amount / total contribution × 100 (rounded)', () => {
        renderWithFormik(<ProfitSharingPattern />, {
            entityType: EntityType.LLP,
            directors: partners(3),
            totalContribution: '3000',
            contribution: [{ amount: '1000' }, { amount: '1500' }, { amount: '500' }],
        });
        expect(within(rowFor('P1 Kumar')).getByText('33%')).toBeInTheDocument();
        expect(within(rowFor('P2 Kumar')).getByText('50%')).toBeInTheDocument();
        expect(within(rowFor('P3 Kumar')).getByText('17%')).toBeInTheDocument();
    });

    it('leaves a manual split untouched when it already adds up to the total', () => {
        const { values } = renderWithFormik(<ProfitSharingPattern />, {
            entityType: EntityType.LLP,
            directors: partners(2),
            totalContribution: '1000',
            contribution: [{ amount: '700' }, { amount: '300' }],
        });
        expect(values().contribution).toEqual([{ amount: '700' }, { amount: '300' }]);
        expect(within(rowFor('P1 Kumar')).getByText('70%')).toBeInTheDocument();
    });

    it('splits the total equally across partners, giving the remainder to the first', async () => {
        const { values } = renderWithFormik(<ProfitSharingPattern />, {
            entityType: EntityType.LLP,
            directors: partners(3),
            totalContribution: '1001',
            contribution: [],
        });
        await waitFor(() =>
            expect(values().contribution.map((c: { amount: string }) => c.amount)).toEqual([
                '335',
                '333',
                '333',
            ])
        );
    });

    it('re-splits equally when the total changes and the amounts no longer add up', async () => {
        const { values, formik } = renderWithFormik(<ProfitSharingPattern />, {
            entityType: EntityType.LLP,
            directors: partners(2),
            totalContribution: '1000',
            contribution: [{ amount: '600' }, { amount: '400' }],
        });
        await act(async () => {
            await formik().setFieldValue('totalContribution', '900');
        });
        await waitFor(() =>
            expect(values().contribution.map((c: { amount: string }) => c.amount)).toEqual([
                '450',
                '450',
            ])
        );
        expect(within(rowFor('P1 Kumar')).getByText('50%')).toBeInTheDocument();
    });

    it('does not split and shows 0% while no total is entered', () => {
        const { values } = renderWithFormik(<ProfitSharingPattern />, {
            entityType: EntityType.LLP,
            directors: partners(2),
            totalContribution: '',
            contribution: [{ amount: '500' }],
        });
        expect(values().contribution).toEqual([{ amount: '500' }]);
        expect(within(rowFor('P1 Kumar')).getByText('0%')).toBeInTheDocument();
    });
});
