import { useCallback, useState } from 'react';

import dayjs from 'dayjs';
import { saveAs } from 'file-saver';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { exportInvoicesApi } from '../../api/invoices';
import { GetAllInvoicesPayload } from '../../types/invoice';

export type InvoiceExportFormat = 'csv' | 'excel';

const EXTENSION: Record<InvoiceExportFormat, string> = { csv: 'csv', excel: 'xlsx' };

// Downloads the invoice list, with the filters it currently shows, as CSV or Excel.
const useInvoiceExport = (filters: GetAllInvoicesPayload) => {
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [exportingFormat, setExportingFormat] = useState<InvoiceExportFormat | null>(null);

    const exportInvoices = useCallback(
        async (format: InvoiceExportFormat) => {
            setExportingFormat(format);
            const resp = await exportInvoicesApi({
                userId: id,
                userType: role,
                ...filters,
                format,
            });
            setExportingFormat(null);

            const bufferData = resp.success ? resp.file?.buffer?.data : null;
            if (!resp.success || !bufferData) {
                dispatch(
                    showToast({
                        description:
                            (!resp.success && resp.message) ||
                            'Something went wrong while exporting invoices.',
                        variant: 'error',
                    })
                );
                return;
            }

            const blob = new Blob([new Uint8Array(bufferData)], { type: resp.file.fileType });
            saveAs(blob, `invoices-${dayjs().format('YYYY-MM-DD')}.${EXTENSION[format]}`);
        },
        [dispatch, filters, id, role]
    );

    return { exportInvoices, exportingFormat };
};

export default useInvoiceExport;
