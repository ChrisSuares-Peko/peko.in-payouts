import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useFilter from '../../hooks/useFilter';

const prev = { searchText: 'old', page: 4, itemsPerPage: 10, from: 'a', to: 'b', sort: 'desc' };

describe('logisticsNew useFilter', () => {
    const setFilter = vi.fn();
    const applyLast = () => setFilter.mock.calls.at(-1)![0](prev);

    beforeEach(() => {
        setFilter.mockReset();
    });

    const render = () =>
        renderHook(() =>
            useFilter({ setFilter, initalStartDate: '2026-01-01', initalEndDate: '2026-01-31' })
        ).result.current;

    it('handleSearch sets searchText, strips emoji and resets page', () => {
        render().handleSearch({ target: { value: 'abc😀 12' } });
        expect(applyLast()).toEqual({ ...prev, searchText: 'abc 12', page: 1 });
    });

    it('handlePageChange updates page and itemsPerPage', () => {
        render().handlePageChange!(3, 25);
        expect(applyLast()).toEqual({ ...prev, page: 3, itemsPerPage: 25 });
    });

    it('handleDateChange sets range from date strings', () => {
        render().handleDateChange([{}, {}], ['2026-02-01', '2026-02-10']);
        expect(applyLast()).toEqual({ ...prev, from: '2026-02-01', to: '2026-02-10', page: 1 });
    });

    it('handleDateChange resets to initial range when cleared', () => {
        render().handleDateChange(null, ['', '']);
        expect(applyLast()).toEqual({ ...prev, from: '2026-01-01', to: '2026-01-31', page: 1 });
    });

    it('handleFromChange sets/clears from', () => {
        const h = render();
        h.handleFromChange!({} as any, '2026-03-01');
        expect(applyLast()).toEqual({ ...prev, from: '2026-03-01', page: 1 });
        // antd passes null when the picker is cleared; the handler is typed as Dayjs.
        h.handleFromChange!(null as any, '');
        expect(applyLast()).toEqual({ ...prev, from: '2026-01-01', page: 1 });
    });

    it('handleToChange sets/clears to', () => {
        const h = render();
        h.handleToChange!({} as any, '2026-03-05');
        expect(applyLast()).toEqual({ ...prev, to: '2026-03-05', page: 1 });
        h.handleToChange!(null as any, '');
        expect(applyLast()).toEqual({ ...prev, to: '2026-01-31', page: 1 });
    });
});
