import { useCallback } from 'react';

import { saveAs } from 'file-saver';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { exportAllTransactions } from '../api';
import { AllTransactionExportFormat, AllTransactionFilters } from '../types';

const EXTENSIONS: Record<AllTransactionExportFormat, string> = {
    excel: 'xlsx',
    csv: 'csv',
    pdf: 'pdf',
};

const useAllTransactionsExport = (filters: AllTransactionFilters, total: number) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const exportAs = useCallback(
        async (format: AllTransactionExportFormat) => {
            if (!total) {
                dispatch(
                    showToast({
                        description: 'There are no transactions to export for these filters.',
                        variant: 'error',
                    })
                );
                return;
            }
            const blob = await exportAllTransactions({
                userId: id,
                userType: role,
                format,
                ...filters,
            });
            if (!blob) {
                dispatch(
                    showToast({
                        description:
                            'Could not export the transactions. If there are many rows, narrow the date range and try again.',
                        variant: 'error',
                    })
                );
                return;
            }
            saveAs(blob, `All Transactions ${filters.from} to ${filters.to}.${EXTENSIONS[format]}`);
        },
        [dispatch, id, role, filters, total]
    );

    return { exportAs };
};

export default useAllTransactionsExport;
