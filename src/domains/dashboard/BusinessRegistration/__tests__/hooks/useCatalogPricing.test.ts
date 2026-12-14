import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCatalogPricing } from '../../hooks/useCatalogPricing';
import { EntityType } from '../../types';
import { CATALOG_SERVICE_IDS } from '../../utils/catalog';

const { getCatalogMock, parseCatalogMock } = vi.hoisted(() => ({
    getCatalogMock: vi.fn(),
    parseCatalogMock: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel({ reducer: { auth: { id: '42', role: 'admin' } } }),
}));

vi.mock('../../api', async importOriginal => ({
    ...(await importOriginal<any>()),
    getCatalog: getCatalogMock,
}));

vi.mock('../../utils/catalog', async importOriginal => ({
    ...(await importOriginal<any>()),
    parseCatalog: parseCatalogMock,
}));

const entityWithCatalog = EntityType.PRIVATE_LIMITED;
// OPC has no IndiaFilings catalog entry, so the caller uses its fallback price.
const entityWithoutCatalog = EntityType.OPC;

describe('useCatalogPricing', () => {
    beforeEach(() => {
        getCatalogMock.mockReset();
        parseCatalogMock.mockReset();
    });

    it('does not fetch and returns null pricing without an entity', () => {
        const { result } = renderHook(() => useCatalogPricing(undefined));

        expect(getCatalogMock).not.toHaveBeenCalled();
        expect(result.current).toEqual({ pricing: null, loading: false });
    });

    it('does not fetch for an entity with no catalog service id', () => {
        const { result } = renderHook(() => useCatalogPricing(entityWithoutCatalog));

        expect(getCatalogMock).not.toHaveBeenCalled();
        expect(result.current.pricing).toBeNull();
    });

    it('fetches the catalog for the entity and exposes the parsed pricing', async () => {
        getCatalogMock.mockResolvedValue({ raw: true });
        parseCatalogMock.mockReturnValue({ total: 4999 });

        const { result } = renderHook(() => useCatalogPricing(entityWithCatalog));

        expect(result.current.loading).toBe(true);
        await waitFor(() => expect(result.current.loading).toBe(false));

        expect(getCatalogMock).toHaveBeenCalledWith({
            userId: 42,
            userType: 'admin',
            serviceId: CATALOG_SERVICE_IDS[entityWithCatalog as keyof typeof CATALOG_SERVICE_IDS],
        });
        expect(parseCatalogMock).toHaveBeenCalledWith({ raw: true });
        expect(result.current.pricing).toEqual({ total: 4999 });
    });

    it('resolves to null pricing when the API returns nothing, so the caller uses its fallback', async () => {
        getCatalogMock.mockResolvedValue(undefined);

        const { result } = renderHook(() => useCatalogPricing(entityWithCatalog));

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(parseCatalogMock).not.toHaveBeenCalled();
        expect(result.current.pricing).toBeNull();
    });

    it('ignores a response that arrives after unmount', async () => {
        let resolve!: (v: unknown) => void;
        getCatalogMock.mockReturnValue(new Promise(r => {
            resolve = r;
        }));

        const { unmount } = renderHook(() => useCatalogPricing(entityWithCatalog));
        unmount();
        resolve({ raw: true });
        await Promise.resolve();

        expect(parseCatalogMock).not.toHaveBeenCalled();
    });
});
