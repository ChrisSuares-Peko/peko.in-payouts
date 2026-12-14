import { useEffect, useState } from 'react';

import { useFormik } from 'formik';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { cancelDocumentApi, getCancelCheckApi } from '../../api/documents';
import { cancelDocumentSchema } from '../../schema/cancelInvoiceSchema';
import { CancelBlocker, CancelFormValues } from '../../types/cancelInvoice';

const INITIAL_VALUES: CancelFormValues = { reason: '', remark: '' };

interface Params {
    open: boolean;
    documentId: string | null;
    onCancelled: () => void;
}

// Drives the cancel dialog: on open it asks the backend what blocks the cancel (payments,
// credit notes, IRN, …). With no blockers the reason form is shown and submits the cancel.
const useCancelDocument = ({ open, documentId, onCancelled }: Params) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [isChecking, setIsChecking] = useState(false);
    const [checkFailed, setCheckFailed] = useState(false);
    const [blockers, setBlockers] = useState<CancelBlocker[]>([]);

    const formik = useFormik<CancelFormValues>({
        initialValues: INITIAL_VALUES,
        validationSchema: cancelDocumentSchema,
        onSubmit: async values => {
            if (!documentId) return;
            const resp = await cancelDocumentApi({
                userId,
                userType: role,
                invoiceId: documentId,
                reason: values.reason,
                remark: values.remark.trim(),
            });
            // A failed cancel is toasted by the API client and the dialog stays open.
            if (resp && resp.status) {
                dispatch(showToast({ description: resp.message, variant: 'success' }));
                onCancelled();
            }
        },
    });

    const { resetForm } = formik;

    useEffect(() => {
        let ignore = false;
        if (open && documentId) {
            resetForm();
            setBlockers([]);
            setCheckFailed(false);
            setIsChecking(true);
            getCancelCheckApi({ userId, userType: role, invoiceId: documentId }).then(result => {
                if (ignore) return;
                if (result) setBlockers(result.blockers);
                else setCheckFailed(true);
                setIsChecking(false);
            });
        }
        return () => {
            ignore = true;
        };
    }, [open, documentId, userId, role, resetForm]);

    return { formik, isChecking, checkFailed, blockers };
};

export default useCancelDocument;
