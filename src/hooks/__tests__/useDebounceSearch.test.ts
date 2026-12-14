import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useDebounceSearch from '../useDebounceSearch';

describe('useDebounceSearch', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('does not touch the filters on mount (that caused a duplicate list fetch)', () => {
        const setFilters = vi.fn();
        renderHook(() => useDebounceSearch(setFilters));
        act(() => vi.advanceTimersByTime(500));
        expect(setFilters).not.toHaveBeenCalled();
    });

    it('updates the filters and resets to page 1 once the user types', () => {
        const setFilters = vi.fn();
        const { result } = renderHook(() => useDebounceSearch(setFilters));
        act(() => result.current.updateSearchText({ target: { value: 'INV' } } as any));
        act(() => vi.advanceTimersByTime(400));
        expect(setFilters).toHaveBeenCalledTimes(1);
        const updater = setFilters.mock.calls[0][0];
        expect(updater({ page: 3, searchText: '' })).toEqual({ page: 1, searchText: 'INV' });
    });
});
