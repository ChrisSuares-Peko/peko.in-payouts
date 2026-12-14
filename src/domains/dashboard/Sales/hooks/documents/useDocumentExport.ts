import { useCallback, useState } from 'react';

import dayjs from 'dayjs';
import { saveAs } from 'file-saver';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { exportDocumentsApi } from '../../api/documents';
import { DocumentType, GetAllDocumentsPayload } from '../../types/documents';

export type DocumentExportFormat = 'csv' | 'excel';

const EXTENSION: Record<DocumentExportFormat, string> = { csv: 'csv', excel: 'xlsx' };

const FILE_PREFIX: Record<DocumentType, string> = {
    INVOICE: 'invoices',
    SALES_ORDER: 'sales-orders',
    QUOTATION: 'quotations',
};

// Downloads the list, with the filters it currently shows, as CSV or Excel. Same as Invoicing.
const useDocumentExport = (filters: GetAllDocumentsPayload, documentType: DocumentType) => {
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [exportingFormat, setExportingFormat] = useState<DocumentExportFormat | null>(null);

    const exportDocuments = useCallback(
        async (format: DocumentExportFormat) => {
            setExportingFormat(format);
            const resp = await exportDocumentsApi({
                userId: id,
                userType: role,
                ...filters,
                documentType,
                format,
            });
            setExportingFormat(null);

            const bufferData = resp.success ? resp.file?.buffer?.data : null;
            if (!resp.success || !bufferData) {
                dispatch(
                    showToast({
                        description:
                            (!resp.success && resp.message) ||
                            'Something went wrong while exporting.',
                        variant: 'error',
                    })
                );
                return;
            }

            const blob = new Blob([new Uint8Array(bufferData)], { type: resp.file.fileType });
            saveAs(
                blob,
                `${FILE_PREFIX[documentType]}-${dayjs().format('YYYY-MM-DD')}.${EXTENSION[format]}`
            );
        },
        [dispatch, filters, documentType, id, role]
    );

    return { exportDocuments, exportingFormat };
};

export default useDocumentExport;
