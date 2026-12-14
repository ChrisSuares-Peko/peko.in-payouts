import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFilteredDeliveryCompanies } from '../../../hooks/home/useFilteredDeliveryCompanies';

const data: any[] = [
    { deliveryCompanyId: 1, courierName: 'Delhivery', price: 300, serviceType: 'Surface' },
    { deliveryCompanyId: 2, courierName: 'BlueDart', price: 120, serviceType: 'Express' },
    { deliveryCompanyId: 3, courierName: 'Xpressbees', price: 450, serviceType: 'Air' },
];

const ids = (arr: any[]) => arr.map(i => i.deliveryCompanyId);

describe('useFilteredDeliveryCompanies', () => {
    it('returns [] for null data', () => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data: null }));
        expect(result.current.filteredData).toEqual([]);
    });

    it('defaults to cheapest-first sort without mutating input', () => {
        const input = [...data];
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data: input }));
        expect(result.current.sortBy).toBe('cheapest');
        expect(ids(result.current.filteredData)).toEqual([2, 1, 3]);
        expect(ids(input)).toEqual([1, 2, 3]);
    });

    it.each([
        ['expensive', [3, 1, 2]],
        ['companyAZ', [2, 1, 3]],
        ['companyZA', [3, 1, 2]],
        ['unknown', [1, 2, 3]],
    ])('sorts by %s', (sortBy, expected) => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data }));
        act(() => result.current.setSortBy(sortBy));
        expect(ids(result.current.filteredData)).toEqual(expected);
    });

    it('filters by courier name (case-insensitive)', () => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data }));
        act(() => result.current.handleSearchChange('BLUE'));
        expect(result.current.searchTerm).toBe('BLUE');
        expect(ids(result.current.filteredData)).toEqual([2]);
    });

    it('filters by price and service type', () => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data }));
        act(() => result.current.handleSearchChange('45'));
        expect(ids(result.current.filteredData)).toEqual([3]);
        act(() => result.current.handleSearchChange('surf'));
        expect(ids(result.current.filteredData)).toEqual([1]);
    });

    it('treats whitespace-only search as no filter', () => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data }));
        act(() => result.current.handleSearchChange('   '));
        expect(result.current.filteredData).toHaveLength(3);
    });

    it('ignores leading/trailing whitespace in the search term', () => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data }));
        act(() => result.current.handleSearchChange(' bluedart '));
        // BUG: useFilteredDeliveryCompanies.ts:23 checks searchTerm.trim() but
        // matches with the untrimmed term, so padded input finds nothing.
        expect(ids(result.current.filteredData)).toEqual([2]);
    });

    it('returns [] when nothing matches', () => {
        const { result } = renderHook(() => useFilteredDeliveryCompanies({ data }));
        act(() => result.current.handleSearchChange('fedex'));
        expect(result.current.filteredData).toEqual([]);
    });
});
