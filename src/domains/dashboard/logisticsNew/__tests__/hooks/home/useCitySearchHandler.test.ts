import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCitySearchHandler } from '../../../hooks/home/useCitySearchHandler';

const { store } = vi.hoisted(() => ({ store: { state: {} as any } }));

vi.mock('react-redux', () => ({
    useSelector: (sel: any) => sel(store.state),
}));

const originOptions = [{ label: 'Kochi', value: 'p1' }];
const destOptions = [{ label: 'Mumbai', value: 'p2' }];

const buildState = (originValue = '', destValue = '') => ({
    reducer: {
        logisticsV3: {
            searchDetails: {
                originCity: { searchtext: '', value: originValue, options: originOptions },
                destinationCity: { searchtext: '', value: destValue, options: destOptions },
            },
        },
    },
});

describe('useCitySearchHandler', () => {
    const getOrginCity = vi.fn();
    const getDestinationCity = vi.fn();
    const setOrginCityData = vi.fn();
    const setDestinationCityData = vi.fn();

    const baseProps = {
        debouncedOrginSearchKey: 'Ko',
        debouncedDestinationSearchKey: 'Mu',
        getOrginCity,
        getDestinationCity,
        orginCityData: [] as any[],
        destinationCityData: [] as any[],
        setOrginCityData,
        setDestinationCityData,
    };

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        store.state = buildState();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('fetches origin and destination cities after 500ms', () => {
        renderHook(() => useCitySearchHandler(baseProps));
        act(() => vi.advanceTimersByTime(499));
        expect(getOrginCity).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(getOrginCity).toHaveBeenCalledWith('Ko');
        expect(getDestinationCity).toHaveBeenCalledWith('Mu');
    });

    it('debounces rapid key changes to the latest value', () => {
        const { rerender } = renderHook(props => useCitySearchHandler(props), {
            initialProps: baseProps,
        });
        act(() => vi.advanceTimersByTime(200));
        rerender({ ...baseProps, debouncedOrginSearchKey: 'Koc' });
        act(() => vi.advanceTimersByTime(500));
        expect(getOrginCity).toHaveBeenCalledTimes(1);
        expect(getOrginCity).toHaveBeenCalledWith('Koc');
    });

    it('restores stored options on mount when local lists are empty and a value is selected', () => {
        store.state = buildState('p1', 'p2');
        renderHook(() => useCitySearchHandler(baseProps));
        expect(setOrginCityData).toHaveBeenCalledWith(originOptions);
        expect(setDestinationCityData).toHaveBeenCalledWith(destOptions);
    });

    it('does not restore options when nothing was selected', () => {
        renderHook(() => useCitySearchHandler(baseProps));
        expect(setOrginCityData).not.toHaveBeenCalled();
        expect(setDestinationCityData).not.toHaveBeenCalled();
    });

    it('does not overwrite non-empty local lists', () => {
        store.state = buildState('p1', 'p2');
        renderHook(() =>
            useCitySearchHandler({
                ...baseProps,
                orginCityData: [{ label: 'x', value: 'x' }],
                destinationCityData: [{ label: 'y', value: 'y' }],
            })
        );
        expect(setOrginCityData).not.toHaveBeenCalled();
        expect(setDestinationCityData).not.toHaveBeenCalled();
    });
});
