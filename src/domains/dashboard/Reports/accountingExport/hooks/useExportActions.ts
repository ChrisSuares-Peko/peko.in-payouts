import { useCallback, useState } from 'react';

import { UserPayload } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    exportRows as exportRowsApi,
    retryExport as retryExportApi,
} from '../api/accountingExport';
import { ExportItem, ExportResponse, ExportScope, ProviderSlug, RetryEntry } from '../types';

interface Options {
    payload: UserPayload;
    slug: ProviderSlug | null;
    scope?: ExportScope;
    onDone?: (result: ExportResponse) => Promise<unknown> | void;
}

export const EXPORT_BATCH_SIZE = 25;

const chunk = <T>(list: T[], size: number): T[][] => {
    const chunks: T[][] = [];
    for (let index = 0; index < list.length; index += size) {
        chunks.push(list.slice(index, index + size));
    }
    return chunks;
};

export const mergeExportResults = (responses: ExportResponse[]): ExportResponse => ({
    batchId: responses[responses.length - 1].batchId,
    results: responses.flatMap(response => response.results),
    authError: responses.some(response => response.authError),
    rateLimited: responses.some(response => response.rateLimited),
    limitReached: responses.some(response => response.limitReached),
});

export const summarizeExport = (result: ExportResponse) => {
    const exported = result.results.filter(item => item.status === 'EXPORTED').length;
    const failed = result.results.filter(item => item.status === 'FAILED').length;
    const skipped = result.results.filter(item => item.status === 'SKIPPED').length;
    if (result.authError) {
        return {
            variant: 'warning' as const,
            description: 'Zoho Books rejected the connection. Reconnect it from Switch / manage.',
        };
    }
    if (result.rateLimited) {
        return {
            variant: 'warning' as const,
            description:
                'Zoho Books API limit reached. Already-posted entries are kept; try the rest later.',
        };
    }
    if (result.limitReached) {
        return {
            variant: 'warning' as const,
            description: `Export limit reached for your plan${exported ? `, ${exported} exported before it` : ''}. Upgrade to export more.`,
        };
    }
    if (failed === 0 && exported > 0) {
        return {
            variant: 'success' as const,
            description: `${exported} ${exported === 1 ? 'entry' : 'entries'} exported`,
        };
    }
    if (exported === 0 && failed === 0 && skipped > 0) {
        return { variant: 'info' as const, description: 'Nothing new to export' };
    }
    return {
        variant: 'warning' as const,
        description: `${exported} exported, ${failed} failed${skipped ? `, ${skipped} skipped` : ''}`,
    };
};

export const useExportActions = ({ payload, slug, scope = 'reports', onDone }: Options) => {
    const dispatch = useAppDispatch();
    const [exporting, setExporting] = useState(false);
    const [lastResult, setLastResult] = useState<ExportResponse | null>(null);

    const finish = useCallback(
        async (result: ExportResponse | false) => {
            setExporting(false);
            if (!result) return null;
            setLastResult(result);
            dispatch(showToast(summarizeExport(result)));
            if (onDone) await onDone(result);
            return result;
        },
        [dispatch, onDone]
    );

    const exportItems = useCallback(
        async (items: ExportItem[]) => {
            if (!slug || !items.length) return null;
            setExporting(true);
            const batches = chunk(items, EXPORT_BATCH_SIZE);
            const send = async (
                index: number,
                done: ExportResponse[]
            ): Promise<ExportResponse[]> => {
                if (index >= batches.length) return done;
                const response = await exportRowsApi(payload, slug, batches[index], scope);

                if (!response) return done;
                const next = [...done, response];
                if (response.authError || response.rateLimited || response.limitReached)
                    return next;
                return send(index + 1, next);
            };
            const responses = await send(0, []);
            return finish(responses.length ? mergeExportResults(responses) : false);
        },
        [payload, slug, scope, finish]
    );

    const retry = useCallback(
        async (entries: RetryEntry[]) => {
            if (!slug || !entries.length) return null;
            setExporting(true);
            return finish(await retryExportApi(payload, slug, entries, scope));
        },
        [payload, slug, scope, finish]
    );

    return { exporting, lastResult, exportItems, retry };
};
