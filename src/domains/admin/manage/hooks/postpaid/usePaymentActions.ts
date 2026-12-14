import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getProofFile,
    recordPayment as recordPaymentApi,
    rejectPayment as rejectPaymentApi,
    reversePayment as reversePaymentApi,
    verifyPayment as verifyPaymentApi,
} from '../../api/postpaid/payments';
import {
    PaymentActionResult,
    PostpaidPaymentRow,
    RecordPaymentPayload,
    VerifyPaymentPayload,
} from '../../types/postpaid/payments';

const MIME_BY_TYPE: Record<string, string> = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
};

const REVOKE_AFTER_MS = 10000;

type Props = {
    onChanged?: () => void;
};

export const verifiedMessage = (result: PaymentActionResult) => {
    if (result.pendingApproval) return 'Sent to a second admin for approval.';
    return result.duplicate
        ? 'This payment was already verified.'
        : 'Payment verified and applied to the bills.';
};

const usePaymentActions = ({ onChanged }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isBusy, setIsBusy] = useState(false);
    const [openingId, setOpeningId] = useState<string | null>(null);

    const toast = useCallback(
        (variant: 'success' | 'error', description: string) =>
            dispatch(showToast({ variant, description })),
        [dispatch]
    );

    const run = useCallback(
        async <T>(call: () => Promise<T | false>, success: string | ((result: T) => string)) => {
            setIsBusy(true);
            const res = await call();
            setIsBusy(false);
            if (!res) return false;
            toast('success', typeof success === 'string' ? success : success(res));
            onChanged?.();
            return true;
        },
        [toast, onChanged]
    );

    const verify = useCallback(
        (paymentId: string, payload: VerifyPaymentPayload) =>
            run(() => verifyPaymentApi(role, id, paymentId, payload), verifiedMessage),
        [run, role, id]
    );

    const record = useCallback(
        (payload: RecordPaymentPayload) =>
            run(
                () => recordPaymentApi(role, id, payload),
                result =>
                    result.pendingApproval
                        ? 'Bank credit recorded and sent to a second admin for approval.'
                        : 'Bank credit recorded and applied to the bills.'
            ),
        [run, role, id]
    );

    const reject = useCallback(
        (paymentId: string, remarks: string) =>
            run(() => rejectPaymentApi(role, id, paymentId, remarks), 'Payment rejected.'),
        [run, role, id]
    );

    const reverse = useCallback(
        (paymentId: string, remarks: string) =>
            run(
                () => reversePaymentApi(role, id, paymentId, remarks),
                'Reversal sent to a second admin for approval.'
            ),
        [run, role, id]
    );

    const openProof = useCallback(
        async (payment: PostpaidPaymentRow) => {
            setOpeningId(payment.id);
            const file = await getProofFile(role, id, payment.id);
            setOpeningId(null);
            if (!file || !file.buffer?.data) {
                toast('error', 'Could not open the proof file.');
                return false;
            }
            const extension = (file.type || '').toLowerCase();
            const blob = new Blob([new Uint8Array(file.buffer.data)], {
                type: MIME_BY_TYPE[extension] ?? 'application/octet-stream',
            });
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener,noreferrer');
            setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
            return true;
        },
        [role, id, toast]
    );

    return { verify, record, reject, reverse, openProof, isBusy, openingId };
};

export default usePaymentActions;
