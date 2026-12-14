import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPayment, getProofFile } from '../../api/postpaid/payments';
import { PostpaidPaymentDetail } from '../../types/postpaid/payments';

const MIME_BY_TYPE: Record<string, string> = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
};

export type PaymentProof = { url: string; mime: string; extension: string };

const usePaymentDetail = (paymentId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [detail, setDetail] = useState<PostpaidPaymentDetail | null>(null);
    const [proof, setProof] = useState<PaymentProof | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!paymentId) {
            setDetail(null);
            setProof(null);
            return undefined;
        }
        let active = true;
        let url: string | null = null;
        setIsLoading(true);
        setDetail(null);
        setProof(null);
        const load = async () => {
            const payment = await getPayment(role, id, paymentId);
            if (!active) return;
            setDetail(payment || null);
            if (payment && payment.hasProof) {
                const file = await getProofFile(role, id, paymentId);
                if (!active) return;
                if (file && file.buffer?.data) {
                    const extension = (file.type || '').toLowerCase();
                    const mime = MIME_BY_TYPE[extension] ?? 'application/octet-stream';
                    url = URL.createObjectURL(
                        new Blob([new Uint8Array(file.buffer.data)], { type: mime })
                    );
                    setProof({ url, mime, extension });
                }
            }
            setIsLoading(false);
        };
        load();
        return () => {
            active = false;
            if (url) URL.revokeObjectURL(url);
        };
    }, [role, id, paymentId]);

    return { detail, proof, isLoading };
};

export default usePaymentDetail;
