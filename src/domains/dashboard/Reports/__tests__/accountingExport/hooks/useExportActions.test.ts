import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import { exportRows, retryExport } from '../../../accountingExport/api/accountingExport';
import {
    summarizeExport,
    useExportActions,
} from '../../../accountingExport/hooks/useExportActions';
import { ExportResponse } from '../../../accountingExport/types';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));
vi.mock('../../../accountingExport/api/accountingExport', () => ({
    exportRows: vi.fn(),
    retryExport: vi.fn(),
}));

const response = (overrides: Partial<ExportResponse> = {}): ExportResponse => ({
    batchId: 'b1',
    results: [
        {
            rowKey: 'ORDER:1:SERVICE',
            corporateTxnId: '1',
            kind: 'SERVICE',
            status: 'EXPORTED',
            errorMessage: null,
            errorHint: null,
            providerEntryId: 'e1',
        },
        {
            rowKey: 'ORDER:1:PLATFORM_FEE',
            corporateTxnId: '1',
            kind: 'PLATFORM_FEE',
            status: 'FAILED',
            errorMessage: 'Vendor missing',
            errorHint: null,
            providerEntryId: null,
        },
    ],
    authError: false,
    rateLimited: false,
    limitReached: false,
    ...overrides,
});

describe('summarizeExport', () => {
    it('describes the outcome for the toast', () => {
        expect(summarizeExport(response())).toEqual({
            variant: 'warning',
            description: '1 exported, 1 failed',
        });
        expect(summarizeExport(response({ results: [response().results[0]] }))).toEqual({
            variant: 'success',
            description: '1 entry exported',
        });
        expect(
            summarizeExport(response({ results: [response().results[0], response().results[0]] }))
        ).toEqual({ variant: 'success', description: '2 entries exported' });
        expect(summarizeExport(response({ authError: true })).description).toContain('Reconnect');
        expect(summarizeExport(response({ rateLimited: true })).description).toContain('API limit');
        expect(
            summarizeExport(
                response({ results: [{ ...response().results[0], status: 'SKIPPED' }] })
            )
        ).toEqual({ variant: 'info', description: 'Nothing new to export' });
    });
});

describe('useExportActions', () => {
    const dispatch = vi.fn();
    const payload = { userId: 1, userType: 'corporate' };

    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as any).mockReturnValue(dispatch);
    });

    it('exports, toasts the summary and hands the result to onDone', async () => {
        (exportRows as any).mockResolvedValue(response());
        const onDone = vi.fn().mockResolvedValue(undefined);
        const { result } = renderHook(() =>
            useExportActions({ payload, slug: 'zoho-books', onDone })
        );

        await act(async () => {
            await result.current.exportItems([{ rowKey: 'ORDER:1:SERVICE' } as any]);
        });

        expect(exportRows).toHaveBeenCalledWith(
            payload,
            'zoho-books',
            [{ rowKey: 'ORDER:1:SERVICE' }],
            'reports'
        );

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: { variant: 'warning', description: '1 exported, 1 failed' },
            })
        );
        expect(onDone).toHaveBeenCalledWith(response());
        expect(result.current.lastResult?.batchId).toBe('b1');
        expect(result.current.exporting).toBe(false);
    });

    it('sends a large selection in batches of 25, in order, and merges the results', async () => {
        (exportRows as any).mockResolvedValue(response());
        const onDone = vi.fn().mockResolvedValue(undefined);
        const { result } = renderHook(() =>
            useExportActions({ payload, slug: 'zoho-books', onDone })
        );
        const items = Array.from({ length: 30 }, (_, index) => ({
            rowKey: `ORDER:${index}:SERVICE`,
        }));

        await act(async () => {
            await result.current.exportItems(items as any);
        });

        expect(exportRows).toHaveBeenCalledTimes(2);
        expect((exportRows as any).mock.calls[0][2]).toHaveLength(25);
        expect((exportRows as any).mock.calls[1][2]).toHaveLength(5);
        expect(onDone).toHaveBeenCalledWith(
            expect.objectContaining({ batchId: 'b1', results: expect.any(Array) })
        );
        expect(result.current.lastResult?.results).toHaveLength(4);
    });

    it('retries one entry, does nothing without a provider or items and stays quiet when the call fails', async () => {
        (retryExport as any).mockResolvedValue(false);
        const onDone = vi.fn();
        const { result } = renderHook(() =>
            useExportActions({ payload, slug: 'zoho-books', onDone })
        );

        await act(async () => {
            await result.current.exportItems([]);
            await result.current.retry([{ corporateTxnId: '1', kind: 'PLATFORM_FEE' }]);
        });

        expect(exportRows).not.toHaveBeenCalled();
        expect(retryExport).toHaveBeenCalledWith(
            payload,
            'zoho-books',
            [{ corporateTxnId: '1', kind: 'PLATFORM_FEE' }],
            'reports'
        );
        expect(dispatch).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
    });

    it('forwards the corporate cards scope to the API', async () => {
        (exportRows as any).mockResolvedValue(response());
        (retryExport as any).mockResolvedValue(response());
        const { result } = renderHook(() =>
            useExportActions({ payload, slug: 'zoho-books', scope: 'corporate-cards' })
        );

        await act(async () => {
            await result.current.exportItems([{ rowKey: 'CARD:CC000009:CARD_SPEND' } as any]);
            await result.current.retry([{ corporateTxnId: 'CC000009', kind: 'CARD_SPEND' }]);
        });

        expect(exportRows).toHaveBeenCalledWith(
            payload,
            'zoho-books',
            [{ rowKey: 'CARD:CC000009:CARD_SPEND' }],
            'corporate-cards'
        );
        expect(retryExport).toHaveBeenCalledWith(
            payload,
            'zoho-books',
            [{ corporateTxnId: 'CC000009', kind: 'CARD_SPEND' }],
            'corporate-cards'
        );
    });
});
