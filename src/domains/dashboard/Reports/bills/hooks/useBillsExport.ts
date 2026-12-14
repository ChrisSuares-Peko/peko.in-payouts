import { useCallback } from 'react';

import { saveAs } from 'file-saver';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { exportBills } from '../api';
import { BillExportFormat, BillFilters } from '../types';

const EXTENSIONS: Record<BillExportFormat, string> = { excel: 'xlsx', csv: 'csv', pdf: 'pdf' };

const useBillsExport = (
    { from, to, searchText }: Pick<BillFilters, 'from' | 'to' | 'searchText'>,
    total: number
) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const exportAs = useCallback(
        async (format: BillExportFormat) => {
            if (!total) {
                dispatch(
                    showToast({
                        description: 'There are no bills to export for these filters.',
                        variant: 'error',
                    })
                );
                return;
            }
            const blob = await exportBills({
                userId: id,
                userType: role,
                format,
                from,
                to,
                searchText,
            });
            if (!blob) {
                dispatch(
                    showToast({
                        description:
                            'Could not export the bills. If there are many rows, narrow the date range and try again.',
                        variant: 'error',
                    })
                );
                return;
            }
            saveAs(blob, `Bills ${from} to ${to}.${EXTENSIONS[format]}`);
        },
        [dispatch, id, role, from, to, searchText, total]
    );

    return { exportAs };
};

export default useBillsExport;
