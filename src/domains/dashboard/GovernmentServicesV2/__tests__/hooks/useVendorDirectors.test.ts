import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { addVendorDirectorApi, getVendorBusinessDetailApi } from '../../apis';
import useVendorDirectors from '../../hooks/useVendorDirectors';

vi.mock('../../apis', () => ({
    addVendorDirectorApi: vi.fn(),
    getVendorBusinessDetailApi: vi.fn(),
}));

const DIRECTORS = [{ people_id: 'P1', first_name: 'John' }];
const NEW_DIRECTOR = { first_name: 'Jane', last_name: 'Doe' };

describe('useVendorDirectors', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (getVendorBusinessDetailApi as Mock).mockResolvedValue({ business: null, directors: DIRECTORS, shareholding: [] });
        (addVendorDirectorApi as Mock).mockResolvedValue({ peopleId: 'P2', message: 'ok' });
    });

    it('starts empty and idle', () => {
        const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

        expect(result.current.directors).toEqual([]);
        expect(result.current.isLoadingDirectors).toBe(false);
        expect(result.current.isSavingDirector).toBe(false);
    });

    describe('loadDirectors', () => {
        it('loads the directors for an application', async () => {
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            await act(async () => {
                await result.current.loadDirectors(555);
            });

            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 555);
            expect(result.current.directors).toEqual(DIRECTORS);
            expect(result.current.isLoadingDirectors).toBe(false);
        });

        it('prefers people_info when the detail carries it', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue({ people_info: [{ people_id: 'PI' }], directors: DIRECTORS });
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            await act(async () => {
                await result.current.loadDirectors(555);
            });

            expect(result.current.directors).toEqual([{ people_id: 'PI' }]);
        });

        it('flags loading while the request is in flight', async () => {
            let resolve: (value: unknown) => void = () => {};
            (getVendorBusinessDetailApi as Mock).mockReturnValue(
                new Promise((r) => {
                    resolve = r;
                })
            );
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            act(() => {
                result.current.loadDirectors(555);
            });
            expect(result.current.isLoadingDirectors).toBe(true);

            await act(async () => {
                resolve({ directors: DIRECTORS });
            });
            expect(result.current.isLoadingDirectors).toBe(false);
        });

        it('falls back to an empty list when the lookup fails', async () => {
            (getVendorBusinessDetailApi as Mock).mockResolvedValue(null);
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            act(() => result.current.setDirectors(DIRECTORS));
            await act(async () => {
                await result.current.loadDirectors(555);
            });

            expect(result.current.directors).toEqual([]);
        });

        it.each([null, undefined, '', 0])('clears the list without fetching for application id %s', async (id) => {
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            act(() => result.current.setDirectors(DIRECTORS));
            await act(async () => {
                await result.current.loadDirectors(id);
            });

            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
            expect(result.current.directors).toEqual([]);
        });
    });

    describe('addDirector', () => {
        it('saves with gid/application id, reloads the list and returns the result', async () => {
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            let saved: unknown;
            await act(async () => {
                saved = await result.current.addDirector(NEW_DIRECTOR, 'G1', 555);
            });

            expect(addVendorDirectorApi).toHaveBeenCalledWith(1, 'corporate', {
                ...NEW_DIRECTOR,
                gid: 'G1',
                application_id: 555,
            });
            expect(saved).toEqual({ peopleId: 'P2', message: 'ok' });
            expect(getVendorBusinessDetailApi).toHaveBeenCalledWith(1, 'corporate', 555);
            expect(result.current.directors).toEqual(DIRECTORS);
            expect(result.current.isSavingDirector).toBe(false);
        });

        it('flags saving while the request is in flight', async () => {
            let resolve: (value: unknown) => void = () => {};
            (addVendorDirectorApi as Mock).mockReturnValue(
                new Promise((r) => {
                    resolve = r;
                })
            );
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            act(() => {
                result.current.addDirector(NEW_DIRECTOR, 'G1', 555);
            });
            expect(result.current.isSavingDirector).toBe(true);

            await act(async () => {
                resolve(null);
            });
            await waitFor(() => expect(result.current.isSavingDirector).toBe(false));
        });

        it('does not reload when the save fails', async () => {
            (addVendorDirectorApi as Mock).mockResolvedValue(null);
            const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

            let saved: unknown = 'unset';
            await act(async () => {
                saved = await result.current.addDirector(NEW_DIRECTOR, 'G1', 555);
            });

            expect(saved).toBeNull();
            expect(getVendorBusinessDetailApi).not.toHaveBeenCalled();
            expect(result.current.isSavingDirector).toBe(false);
        });
    });

    it('lets callers seed the list directly', () => {
        const { result } = renderHook(() => useVendorDirectors(1, 'corporate'));

        act(() => result.current.setDirectors(DIRECTORS));

        expect(result.current.directors).toEqual(DIRECTORS);
    });
});
