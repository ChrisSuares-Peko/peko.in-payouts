import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ShareholdingPattern from '../../../../components/steps/opc/ShareholdingPattern';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const rowFor = (name: string) => screen.getByText(name).closest('.border-t') as HTMLElement;

describe('ShareholdingPattern', () => {
    it('Pvt Ltd: excludes a "Director"-only promoter, clears their shares and drops them from the total', async () => {
        const { values } = renderWithFormik(<ShareholdingPattern />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [
                { firstName: 'Dina', promoterType: 'director' },
                { firstName: 'Asha', promoterType: 'director_shareholder' },
                { firstName: 'Ravi', promoterType: 'shareholder' },
            ],
            shareholding: [{ shares: '50' }, { shares: '300' }, { shares: '100' }],
        });

        await waitFor(() => expect(values().shareholding[0]).toEqual({ shares: '', excluded: true }));
        expect(values().shareholding[1]).toEqual({ shares: '300' });
        expect(values().shareholding[2]).toEqual({ shares: '100' });

        expect(screen.queryByText('Dina')).not.toBeInTheDocument();
        // Total = 400 (the excluded director's 50 is not counted).
        expect(within(rowFor('Asha')).getByText('75%')).toBeInTheDocument();
        expect(within(rowFor('Ravi')).getByText('25%')).toBeInTheDocument();
    });

    it('Pvt Ltd: re-includes a promoter whose role changes away from Director-only', async () => {
        const { values, formik } = renderWithFormik(<ShareholdingPattern />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [{ firstName: 'Dina', promoterType: 'director' }],
            shareholding: [{ shares: '', excluded: true }],
        });
        await act(async () => {
            await formik().setFieldValue('directors.0.promoterType', 'director_shareholder');
        });
        await waitFor(() => expect(values().shareholding[0].excluded).toBe(false));
        expect(screen.getByText('Dina')).toBeInTheDocument();
    });

    it('Pvt Ltd: keeps a promoter with no role yet (pre-role drafts) as a shareholder', () => {
        const { values } = renderWithFormik(<ShareholdingPattern />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [{ firstName: 'Old', promoterType: '' }],
            shareholding: [{ shares: '10' }],
        });
        expect(values().shareholding[0]).toEqual({ shares: '10' });
        expect(within(rowFor('Old')).getByText('100%')).toBeInTheDocument();
    });

    it('OPC: never applies the Director-only exclusion — the single member holds 100%', () => {
        const { values } = renderWithFormik(<ShareholdingPattern />, {
            entityType: EntityType.OPC,
            director: { firstName: 'Solo', promoterType: 'director' },
            shareholding: [{ shares: '10000' }],
        });
        expect(values().shareholding[0]).toEqual({ shares: '10000' });
        expect(within(rowFor('Solo')).getByText('100%')).toBeInTheDocument();
    });

    it('shows 0% for every row while no shares are allotted', () => {
        renderWithFormik(<ShareholdingPattern />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [
                { firstName: 'A', promoterType: 'shareholder' },
                { firstName: 'B', promoterType: 'shareholder' },
            ],
            shareholding: [],
        });
        expect(within(rowFor('A')).getByText('0%')).toBeInTheDocument();
        expect(within(rowFor('B')).getByText('0%')).toBeInTheDocument();
    });

    it('labels an unnamed row by its role and position', () => {
        renderWithFormik(<ShareholdingPattern />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [{ promoterType: 'shareholder' }, { promoterType: 'representative' }],
            shareholding: [{ shares: '1' }, { shares: '1' }],
        });
        expect(screen.getByText('Shareholder 1')).toBeInTheDocument();
        expect(screen.getByText('Representative 2')).toBeInTheDocument();
    });
});
