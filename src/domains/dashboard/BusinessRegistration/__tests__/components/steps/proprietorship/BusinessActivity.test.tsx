import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getBusinessActivities } from '../../../../api';
import BusinessActivity from '../../../../components/steps/proprietorship/BusinessActivity';
import { renderWithFormik } from '../formikHarness';

const { state } = vi.hoisted(() => ({
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../api', () => ({ getBusinessActivities: vi.fn() }));

const activitiesMock = vi.mocked(getBusinessActivities);

// API order is deliberately NOT relevance order for the query "tea".
const NIC = [
    { code: '28131', name: 'Manufacture of steam boilers' }, // substring ("s-tea-m")
    { code: '01271', name: 'Growing of tea' }, // word-start
    { code: '10791', name: 'Tea processing' }, // name prefix
    { code: '62011', name: 'Software publishing' }, // no match
];

const activityInput = () => document.getElementById('activitySearch') as HTMLInputElement;

const optionTexts = () =>
    Array.from(document.querySelectorAll('.ant-select-item-option-content')).map(e => e.textContent);

const openAndSearch = async (q: string) => {
    fireEvent.mouseDown(activityInput());
    fireEvent.change(activityInput(), { target: { value: q } });
};

describe('BusinessActivity (NIC picker)', () => {
    beforeEach(() => {
        activitiesMock.mockReset();
        activitiesMock.mockResolvedValue(NIC);
    });

    it('loads the NIC list for the signed-in user', async () => {
        renderWithFormik(<BusinessActivity />, { businessActivities: [] });
        await waitFor(() => expect(activitiesMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate' }));
    });

    it('ranks matches: name prefix, then word-start, then substring; non-matches filtered out', async () => {
        renderWithFormik(<BusinessActivity />, { businessActivities: [] });
        await waitFor(() => expect(activitiesMock).toHaveBeenCalled());
        await openAndSearch('tea');
        await waitFor(() =>
            expect(optionTexts()).toEqual([
                '10791 — Tea processing',
                '01271 — Growing of tea',
                '28131 — Manufacture of steam boilers',
            ])
        );
    });

    it('also matches by NIC code', async () => {
        renderWithFormik(<BusinessActivity />, { businessActivities: [] });
        await waitFor(() => expect(activitiesMock).toHaveBeenCalled());
        await openAndSearch('6201');
        await waitFor(() => expect(optionTexts()).toEqual(['62011 — Software publishing']));
    });

    it('appends the chosen activity and clears the search box', async () => {
        const { values } = renderWithFormik(<BusinessActivity />, {
            businessActivities: [],
            activitySearch: '',
        });
        await waitFor(() => expect(activitiesMock).toHaveBeenCalled());
        await openAndSearch('tea');
        await waitFor(() => expect(screen.getByText('10791 — Tea processing')).toBeInTheDocument());
        fireEvent.click(screen.getByText('10791 — Tea processing'));

        await waitFor(() => expect(values().businessActivities).toHaveLength(1));
        expect(values().businessActivities[0]).toEqual(
            expect.objectContaining({ code: '10791', label: 'Tea processing' })
        );
        expect(values().activitySearch).toBe('');
    });

    it('hides already-selected activities from the options (no duplicates)', async () => {
        renderWithFormik(<BusinessActivity />, {
            businessActivities: [{ code: '10791', label: 'Tea processing' }],
        });
        await waitFor(() => expect(activitiesMock).toHaveBeenCalled());
        await openAndSearch('tea');
        await waitFor(() =>
            expect(optionTexts()).toEqual([
                '01271 — Growing of tea',
                '28131 — Manufacture of steam boilers',
            ])
        );
    });

    it('disables the picker once the maximum number of activities is selected', async () => {
        renderWithFormik(<BusinessActivity maxActivities={2} />, {
            businessActivities: [
                { code: '10791', label: 'Tea processing' },
                { code: '01271', label: 'Growing of tea' },
            ],
        });
        await waitFor(() => expect(activitiesMock).toHaveBeenCalled());
        expect(activityInput()).toBeDisabled();
        expect(screen.getByText('Maximum 2 activities selected')).toBeInTheDocument();
        expect(screen.getByText('(2/2 selected)')).toBeInTheDocument();
    });

    it('removes the activity whose card is closed', async () => {
        const { values } = renderWithFormik(<BusinessActivity />, {
            businessActivities: [
                { code: '10791', label: 'Tea processing' },
                { code: '01271', label: 'Growing of tea' },
            ],
        });
        fireEvent.click(screen.getAllByRole('button', { name: 'Remove activity' })[0]);
        await waitFor(() =>
            expect(values().businessActivities).toEqual([{ code: '01271', label: 'Growing of tea' }])
        );
    });

    it('partnership (descriptionOnly) shows only the free-text description, no NIC picker', () => {
        renderWithFormik(<BusinessActivity descriptionOnly />, { businessActivities: [] });
        expect(activityInput()).toBeNull();
        expect(screen.getByPlaceholderText('Describe the main business activity')).toBeInTheDocument();
    });
});
