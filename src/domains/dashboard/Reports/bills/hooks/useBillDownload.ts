import { useCallback, useState } from 'react';

import { saveAs } from 'file-saver';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { isPdf } from '../../utils/pdf';
import { downloadBill } from '../api';
import { BillEntry } from '../types';

const GENERIC_ERROR =
    'Something went wrong. If the issue persists, please contact support at reach@peko.one';

const useBillDownload = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [downloadingId, setDownloadingId] = useState<string | null>(null);

    const download = useCallback(
        async (bill: BillEntry) => {
            setDownloadingId(bill.id);
            try {
                const data = await downloadBill({
                    userId: id,
                    userType: role,
                    orderId: bill.orderId,
                    document: bill.document,
                });
                const bytes = data ? new Uint8Array(data.pdfBuffer.data) : null;
                if (!data || !bytes || !isPdf(bytes)) {
                    dispatch(showToast({ description: GENERIC_ERROR, variant: 'error' }));
                    return;
                }
                saveAs(
                    new Blob([bytes], { type: 'application/pdf' }),
                    `${data.label}-${bill.corporateTxnId}.pdf`
                );
            } finally {
                setDownloadingId(null);
            }
        },
        [id, role, dispatch]
    );

    return { downloadingId, download };
};

export default useBillDownload;
