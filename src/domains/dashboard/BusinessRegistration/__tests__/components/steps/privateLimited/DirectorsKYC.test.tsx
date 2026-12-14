import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import DirectorsKYC from '../../../../components/steps/privateLimited/DirectorsKYC';
import { EntityType } from '../../../../types';
import { EMPTY_PERSON } from '../../../../utils/person';
import { renderWithFormik } from '../formikHarness';

// Heavy children are out of scope here — the card stub exposes the remove hook.
vi.mock('../../../../components/steps/CollapsiblePersonCard', () => ({
    default: ({
        label,
        index,
        canRemove,
        onRemove,
    }: {
        label: string;
        index: number;
        canRemove: boolean;
        onRemove: () => void;
    }) => (
        <div data-testid="person-card">
            {label} {index + 1}
            <button type="button" disabled={!canRemove} onClick={onRemove}>
                remove-{index}
            </button>
        </div>
    ),
}));
vi.mock('../../../../components/steps/RegisteredOfficeSection', () => ({ default: () => null }));
vi.mock('../../../../components/steps/ImportantRequirements', () => ({ default: () => null }));
vi.mock('../../../../components/steps/SaveProgressNote', () => ({ default: () => null }));

const named = (n: number) => Array.from({ length: n }, (_, i) => ({ ...EMPTY_PERSON, firstName: `D${i}` }));

describe('DirectorsKYC', () => {
    it('seeds a fresh Private Limited draft with the minimum of 2 promoters', async () => {
        const { values } = renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.PRIVATE_LIMITED,
            numberOfDirectors: '',
            directors: [],
        });
        await waitFor(() => expect(values().numberOfDirectors).toBe(2));
        await waitFor(() => expect(values().directors).toEqual([EMPTY_PERSON, EMPTY_PERSON]));
        expect(screen.getAllByTestId('person-card')).toHaveLength(2);
        expect(screen.getByText('Number of Promoters* (2-15)')).toBeInTheDocument();
    });

    it('uses the LLP limits (2-10 partners)', async () => {
        const { values } = renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.LLP,
            directors: [],
        });
        await waitFor(() => expect(values().numberOfDirectors).toBe(2));
        expect(screen.getByText('Number of Partners* (2-10)')).toBeInTheDocument();
    });

    it('keeps a resumed draft count and grows the cards up to it, preserving existing people', async () => {
        const { values } = renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.PRIVATE_LIMITED,
            numberOfDirectors: 3,
            directors: named(1),
        });
        await waitFor(() => expect(values().directors).toHaveLength(3));
        expect(values().numberOfDirectors).toBe(3);
        expect(values().directors[0].firstName).toBe('D0');
        expect(values().directors[2]).toEqual(EMPTY_PERSON);
    });

    it('trims directors and their index-aligned documents when the count is lowered', async () => {
        const { values, formik } = renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.PRIVATE_LIMITED,
            numberOfDirectors: 4,
            directors: named(4),
            documents: { directors: [{ pan: 'a' }, { pan: 'b' }, { pan: 'c' }, { pan: 'd' }] },
        });
        await act(async () => {
            await formik().setFieldValue('numberOfDirectors', 2);
        });
        await waitFor(() => expect(values().directors.map((d: { firstName: string }) => d.firstName)).toEqual(['D0', 'D1']));
        expect(values().documents.directors).toEqual([{ pan: 'a' }, { pan: 'b' }]);
    });

    it('Add appends an empty person and bumps the count', async () => {
        const { values } = renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.PRIVATE_LIMITED,
            numberOfDirectors: 2,
            directors: named(2),
        });
        fireEvent.click(screen.getByRole('button', { name: /Add Promoter/ }));
        await waitFor(() => expect(values().directors).toHaveLength(3));
        expect(values().numberOfDirectors).toBe(3);
        expect(values().directors[2]).toEqual(EMPTY_PERSON);
    });

    it('disables Add at the entity maximum', () => {
        renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.LLP,
            numberOfDirectors: 10,
            directors: named(10),
        });
        expect(screen.getByRole('button', { name: /Add Partner/ })).toBeDisabled();
    });

    it('Remove drops the person, decrements the count and the matching documents entry', async () => {
        const { values } = renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.PRIVATE_LIMITED,
            numberOfDirectors: 3,
            directors: named(3),
            documents: { directors: [{ pan: 'a' }, { pan: 'b' }, { pan: 'c' }] },
        });
        fireEvent.click(screen.getByText('remove-1'));
        await waitFor(() =>
            expect(values().directors.map((d: { firstName: string }) => d.firstName)).toEqual(['D0', 'D2'])
        );
        expect(values().numberOfDirectors).toBe(2);
        expect(values().documents.directors).toEqual([{ pan: 'a' }, { pan: 'c' }]);
    });

    it('does not allow removing the last remaining person', () => {
        renderWithFormik(<DirectorsKYC />, {
            entityType: EntityType.PRIVATE_LIMITED,
            numberOfDirectors: 1,
            directors: named(1),
        });
        expect(screen.getByText('remove-0')).toBeDisabled();
    });
});
