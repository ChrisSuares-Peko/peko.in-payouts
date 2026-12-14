import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import {
    approveApplication,
    assessApplication,
    getDocumentFile,
    requestInfo as requestInfoApi,
    reviewApplication,
    reviewDocument as reviewDocumentApi,
} from '../../api/postpaid/applications';
import {
    AdminApplicationDocument,
    ApplicationDocumentStatus,
    ApproveOutcome,
    AssessmentOutcome,
    RequestInfoValues,
} from '../../types/postpaid/applications';
import { DECISION_META } from '../../utils/postpaid/ruleEngineForm';

const MIME_BY_TYPE: Record<string, string> = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
};

const REVOKE_AFTER_MS = 10000;

const assessmentMessage = ({ assessment }: AssessmentOutcome) =>
    `Scored ${assessment.score}: ${DECISION_META[assessment.decision].label}, limit ₹ ${formatNumberWithLocalString(assessment.suggestedLimit)}.`;

const approveMessage = (outcome: ApproveOutcome) =>
    outcome.approvalId
        ? `Sent for approval #${outcome.approvalId}.`
        : `Approved with a limit of ₹ ${formatNumberWithLocalString(outcome.creditLimit)}.`;

type Props = {
    onChanged?: () => void;
};

const useApplicationReview = ({ onChanged }: Props = {}) => {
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
        async (call: () => Promise<unknown>, success: string) => {
            setIsBusy(true);
            const res = await call();
            setIsBusy(false);
            if (!res) return false;
            toast('success', success);
            onChanged?.();
            return true;
        },
        [toast, onChanged]
    );

    const startReview = useCallback(
        (applicationId: string) =>
            run(
                () =>
                    reviewApplication(role, id, applicationId, {
                        action: 'startReview',
                        remarks: '',
                    }),
                'Review started.'
            ),
        [run, role, id]
    );

    const reject = useCallback(
        (applicationId: string, remarks: string) =>
            run(
                () => reviewApplication(role, id, applicationId, { action: 'reject', remarks }),
                'Application rejected.'
            ),
        [run, role, id]
    );

    const requestInfo = useCallback(
        (applicationId: string, values: RequestInfoValues) =>
            run(
                () => requestInfoApi(role, id, applicationId, values),
                'Information requested from the corporate.'
            ),
        [run, role, id]
    );

    const reviewDocument = useCallback(
        (
            applicationId: string,
            documentId: string,
            status: ApplicationDocumentStatus,
            remarks: string
        ) =>
            run(
                () => reviewDocumentApi(role, id, applicationId, documentId, { status, remarks }),
                status === 'verified' ? 'Document verified.' : 'Document rejected.'
            ),
        [run, role, id]
    );

    const openDocument = useCallback(
        async (applicationId: string, document: AdminApplicationDocument) => {
            setOpeningId(document.id);
            const file = await getDocumentFile(role, id, applicationId, document.id);
            setOpeningId(null);
            if (!file || !file.buffer?.data) {
                toast('error', `Could not open ${document.originalName ?? 'the document'}.`);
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

    const assess = useCallback(
        async (applicationId: string) => {
            setIsBusy(true);
            const outcome = await assessApplication(role, id, applicationId);
            setIsBusy(false);
            if (!outcome) return false;
            toast('success', assessmentMessage(outcome));
            onChanged?.();
            return outcome;
        },
        [role, id, toast, onChanged]
    );

    const approve = useCallback(
        async (applicationId: string) => {
            setIsBusy(true);
            const outcome = await approveApplication(role, id, applicationId);
            setIsBusy(false);
            if (!outcome) return false;
            toast('success', approveMessage(outcome));
            onChanged?.();
            return outcome;
        },
        [role, id, toast, onChanged]
    );

    return {
        startReview,
        reject,
        requestInfo,
        reviewDocument,
        openDocument,
        assess,
        approve,
        isBusy,
        openingId,
    };
};

export default useApplicationReview;
