import { renderHook, cleanup, waitFor, act } from '@testing-library/react';
import { vi, describe, it, Mock, expect, beforeEach } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getServiceProvider } from '../../api';
import useServiceProviderApi from '../../hooks/useServiceProviderApi';

const mockDispatch = vi.fn();

vi.mock('../../api', () => ({
    getServiceProvider: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
    useAppSelector: vi.fn(),
}));
const mockGetServiceProvider = getServiceProvider as Mock;
const mockUseAppSelector = useAppSelector as Mock;

const biller = (id: string, name = `Provider ${id}`) => ({
    billerId: id,
    billerName: name,
    billerInputParams: { paramInfo: [{ paramName: 'Consumer Number' }] },
});

describe('useServiceProviderApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        cleanup();
        mockUseAppSelector.mockReturnValue({ role: 'admin', id: '123' });
    });

    it('should initialize with loading state and an empty list', () => {
        mockGetServiceProvider.mockReturnValue(new Promise(() => {}));
        const { result } = renderHook(() => useServiceProviderApi('testCategory'));
        expect(result.current.isLoading).toBe(true);
        expect(result.current.serviceProviderData).toEqual([]);
    });

    it('should fetch service providers and map them to options', async () => {
        mockGetServiceProvider.mockResolvedValue({
            billersArray: [
                {
                    billerId: '1',
                    billerName: 'Provider One',
                    billerInputParams: { paramInfo: [{ param: 'value' }] },
                    billerFetchRequiremet: 'MANDATORY',
                    billerSupportBillValidation: 'NOT_SUPPORTED',
                },
            ],
        });

        const { result } = renderHook(() => useServiceProviderApi('testCategory'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(mockGetServiceProvider).toHaveBeenCalledWith({
            userId: '123',
            userType: 'admin',
            categoryName: 'testCategory',
            page: 1,
            itemsPerPage: 100,
            searchText: '',
        });
        expect(result.current.serviceProviderData).toEqual([
            expect.objectContaining({
                value: '1',
                label: 'Provider One',
                customerParams: [{ param: 'value' }],
                billerFetchRequiremet: 'MANDATORY',
                billerSupportBillValidation: 'NOT_SUPPORTED',
            }),
        ]);
        // Fewer than a full page means there is nothing more to load.
        expect(result.current.hasMore).toBe(false);
    });

    it('wraps a single paramInfo object into an array', async () => {
        mockGetServiceProvider.mockResolvedValue({
            billersArray: [
                {
                    billerId: '2',
                    billerName: 'Single Param',
                    billerInputParams: { paramInfo: { paramName: 'Account ID' } },
                },
            ],
        });

        const { result } = renderHook(() => useServiceProviderApi('testCategory'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.serviceProviderData[0].customerParams).toEqual([
            { paramName: 'Account ID' },
        ]);
    });

    it('should handle API failure gracefully', async () => {
        mockGetServiceProvider.mockResolvedValue(false);

        const { result } = renderHook(() => useServiceProviderApi('testCategory'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.serviceProviderData).toEqual([]);
        expect(result.current.hasMore).toBe(false);
    });

    it('loads the next page and merges results without duplicates', async () => {
        const firstPage = Array.from({ length: 100 }, (_, i) => biller(String(i + 1)));
        mockGetServiceProvider
            .mockResolvedValueOnce({ billersArray: firstPage })
            .mockResolvedValueOnce({ billersArray: [biller('100'), biller('101')] });

        const { result } = renderHook(() => useServiceProviderApi('testCategory'));

        await waitFor(() => expect(result.current.hasMore).toBe(true));
        await waitFor(() => expect(result.current.isLoading).toBe(false));

        act(() => result.current.loadMoreServiceProviders());

        await waitFor(() => expect(result.current.serviceProviderData).toHaveLength(101));
        expect(mockGetServiceProvider).toHaveBeenLastCalledWith(
            expect.objectContaining({ page: 2, searchText: '' })
        );
        expect(result.current.hasMore).toBe(false);
    });

    it('searches from page 1 and replaces the list', async () => {
        mockGetServiceProvider
            .mockResolvedValueOnce({ billersArray: [biller('1'), biller('2')] })
            .mockResolvedValueOnce({ billersArray: [biller('9', 'Tata Power')] });

        const { result } = renderHook(() => useServiceProviderApi('testCategory'));
        await waitFor(() => expect(result.current.serviceProviderData).toHaveLength(2));

        act(() => result.current.handleServiceProviderSearch('tata'));

        await waitFor(() =>
            expect(result.current.serviceProviderData).toEqual([
                expect.objectContaining({ value: '9', label: 'Tata Power' }),
            ])
        );
        expect(mockGetServiceProvider).toHaveBeenLastCalledWith(
            expect.objectContaining({ page: 1, searchText: 'tata' })
        );
    });

    it('should not call API if categoryName is missing', () => {
        const { result } = renderHook(() => useServiceProviderApi());
        expect(getServiceProvider).not.toHaveBeenCalled();
        expect(result.current.serviceProviderData).toEqual([]);
    });
});
