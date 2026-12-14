import { useCallback, useState } from 'react';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { restoreInvoiceApi } from '../../api/documents';

// Restore confirm flow for a cancelled invoice: pick the invoice, confirm, then onRestored.
const useRestoreInvoice = (onRestored: () => void) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [restoreTarget, setRestoreTarget] = useState<{ id: string; number: string } | null>(null);
    const [isRestoring, setIsRestoring] = useState(false);

    const confirmRestore = useCallback(async () => {
        if (!restoreTarget) return;
        setIsRestoring(true);
        const resp = await restoreInvoiceApi({
            userId,
            userType: role,
            invoiceId: restoreTarget.id,
        });
        setIsRestoring(false);
        // A failed restore is toasted by the API client.
        if (resp && resp.status) {
            dispatch(showToast({ description: resp.message, variant: 'success' }));
            setRestoreTarget(null);
            onRestored();
        }
    }, [restoreTarget, userId, role, dispatch, onRestored]);

    return {
        restoreTarget,
        isRestoring,
        openRestore: setRestoreTarget,
        closeRestore: () => setRestoreTarget(null),
        confirmRestore,
    };
};

export default useRestoreInvoice;
