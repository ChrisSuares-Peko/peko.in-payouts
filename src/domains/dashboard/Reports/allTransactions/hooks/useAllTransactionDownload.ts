import { useCallback, useState } from 'react';

import { saveAs } from 'file-saver';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { isPdf } from '../../utils/pdf';
import { downloadAllTransactionDocument } from '../api';
import { AllTransactionDocument, AllTransactionDownloading, AllTransactionEntry } from '../types';

const GENERIC_ERROR =
    'Something went wrong. If the issue persists, please contact support at reach@peko.one';

const savePdf = (bytes: Uint8Array<ArrayBuffer>, name: string) =>
    saveAs(new Blob([bytes], { type: 'application/pdf' }), name);

const useAllTransactionDownload = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [downloading, setDownloading] = useState<AllTransactionDownloading | null>(null);

    const download = useCallback(
        async (entry: AllTransactionEntry, document: AllTransactionDocument) => {
            setDownloading({ corporateTxnId: entry.corporateTxnId, document });
            try {
                const data = await downloadAllTransactionDocument({
                    userId: id,
                    userType: role,
                    corporateTxnId: entry.corporateTxnId,
                    document,
                });
                const bytes = data ? new Uint8Array(data.pdfBuffer.data) : null;
                if (!data || !bytes || !isPdf(bytes)) {
                    dispatch(showToast({ description: GENERIC_ERROR, variant: 'error' }));
                    return;
                }
                const label = document === 'invoice' ? data.label || 'Invoice' : 'Receipt';
                savePdf(bytes, `${label}-${entry.corporateTxnId}.pdf`);
                (data.additionalInvoices || []).forEach(extra => {
                    const extraBytes = new Uint8Array(extra.pdfBuffer.data);
                    if (!isPdf(extraBytes)) return;
                    savePdf(extraBytes, `${extra.label}-${entry.corporateTxnId}.pdf`);
                });
            } catch {
                dispatch(showToast({ description: GENERIC_ERROR, variant: 'error' }));
            } finally {
                setDownloading(null);
            }
        },
        [id, role, dispatch]
    );

    return { downloading, download };
};

export default useAllTransactionDownload;
