import { useCallback, useEffect, useState } from 'react';

import { saveAs } from 'file-saver';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    deleteInvoicePaymentApi,
    downloadManualPaymentReceiptApi,
    getInvoicePaymentsApi,
    recordManualPaymentApi,
    sendManualPaymentReceiptEmailApi,
} from '../../api/collectPayment';
import { getAllCreditNotesApi, updateCreditNoteStatusApi } from '../../api/creditNotes';
import {
    downloadDocumentPdfApi,
    getDocumentById,
    sendDocumentEmail,
    updateDocumentStatus,
} from '../../api/documents';
import { getProfileCompanyApi } from '../../api/settings';
import { InvoiceCopy } from '../../constants/documentDetails';
import { ManualPaymentRecord } from '../../types/CollectPayment';
import { CreditNoteRow, EditableCreditNoteStatus } from '../../types/creditNote';
import { GetDocumentById } from '../../types/documentDetails';
import { DocumentType } from '../../types/documents';

const getPdfBufferData = (data: any): number[] | undefined =>
    data?.pdfBuffer?.data ?? data?.buffer?.data;

// "INV2050" + "QA Traders" -> "INV2050_QA-Traders.pdf". Strips characters that are invalid in
// file names so the download is named after the document, not its internal database id.
export const buildPdfFileName = (
    documentNumber?: string,
    customerName?: string | null,
    // e.g. "Duplicate" for a Rule 48 copy; nothing for the Original.
    suffix?: string
): string => {
    const clean = (s: string) =>
        s
            .trim()
            .replace(/[\\/:*?"<>|]+/g, '')
            .replace(/\s+/g, '-');
    const parts = [documentNumber, customerName, suffix].map(p => clean(p ?? '')).filter(Boolean);
    return parts.length ? `${parts.join('_')}.pdf` : '';
};

const useDocumentDetails = (id?: string, documentType: DocumentType = 'INVOICE') => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [documentData, setDocumentData] = useState<GetDocumentById | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isPreviewLoading, setIsPreviewLoading] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    const [isMarkingComplete, setIsMarkingComplete] = useState(false);
    const [documentHtml, setDocumentHtml] = useState<string | null>(null);
    const [paymentHistory, setPaymentHistory] = useState<ManualPaymentRecord[]>([]);
    const [creditNotes, setCreditNotes] = useState<CreditNoteRow[]>([]);
    const [billerName, setBillerName] = useState('');
    const isInvoice = documentType === 'INVOICE';

    const fetchPayments = useCallback(
        async (invoiceId: string) => {
            const data = await getInvoicePaymentsApi({ userId, userType: role, invoiceId });
            if (data) setPaymentHistory(data);
        },
        [userId, role]
    );

    const fetchCreditNotes = useCallback(
        async (invoiceId: string) => {
            const result = await getAllCreditNotesApi({
                userId,
                userType: role,
                linkedInvoiceId: invoiceId,
                includeCancelled: true,
            });
            if (result) setCreditNotes(result.creditNotes);
        },
        [userId, role]
    );

    const updateCreditNoteStatus = useCallback(
        async (creditNoteId: string, status: EditableCreditNoteStatus): Promise<boolean> => {
            const resp = await updateCreditNoteStatusApi({
                userId,
                userType: role,
                invoiceId: creditNoteId,
                status,
            });
            if (resp && resp.status) {
                if (id) fetchCreditNotes(id);
                return true;
            }
            dispatch(
                showToast({
                    description: (resp as any)?.message || 'Failed to update credit note status.',
                    variant: 'error',
                })
            );
            return false;
        },
        [id, userId, role, dispatch, fetchCreditNotes]
    );

    const fetchDocument = useCallback(() => {
        if (!id) return;
        setIsLoading(true);
        setIsPreviewLoading(true);
        setDocumentHtml(null);

        getDocumentById({ userId, userType: role, documentId: id }).then(data => {
            if (!data) {
                dispatch(
                    showToast({ description: 'Failed to load document details.', variant: 'error' })
                );
            } else {
                const { invoiceType, invoiceNumber, invoiceDate, invoiceHtml, ...rest } = data;
                setDocumentData({
                    transactionType: invoiceType,
                    documentNumber: invoiceNumber,
                    documentDate: invoiceDate,
                    ...rest,
                });
                if (invoiceHtml) setDocumentHtml(invoiceHtml);
            }
            setIsLoading(false);
            setIsPreviewLoading(false);
        });

        if (isInvoice) {
            fetchPayments(id);
            fetchCreditNotes(id);
            getProfileCompanyApi({ userId, userType: role }).then(company => {
                if (company) setBillerName(company.name || '');
            });
        }
    }, [id, userId, role, dispatch, isInvoice, fetchPayments, fetchCreditNotes]);

    const downloadPdf = useCallback(
        async (documentId?: string, fileName?: string, copy?: InvoiceCopy) => {
            if (!documentId) return;
            setIsDownloading(true);
            const resp = await downloadDocumentPdfApi({
                userId,
                userType: role,
                documentId,
                type: 'download',
                copy,
            });
            if (resp && resp.status) {
                const bufferData = getPdfBufferData(resp.data);
                if (!bufferData) {
                    dispatch(
                        showToast({
                            description: 'Could not generate the PDF. Please try again.',
                            variant: 'error',
                        })
                    );
                    setIsDownloading(false);
                    return;
                }
                const arrayBuffer = new Uint8Array(bufferData);
                const blob = new Blob([arrayBuffer], {
                    type: resp.data.fileType || 'application/pdf',
                });
                saveAs(blob, fileName || `document-${documentId}.pdf`);
                dispatch(showToast({ description: 'PDF downloaded.', variant: 'success' }));
            } else if (resp && !resp.status) {
                dispatch(showToast({ description: resp.message, variant: 'error' }));
            } else if (resp === null) {
                // No response body at all (timeout / network drop): the global interceptor stays
                // silent in that case, so surface it here instead of leaving the button dead.
                dispatch(
                    showToast({
                        description: 'Download timed out. Please try again.',
                        variant: 'error',
                    })
                );
            }
            setIsDownloading(false);
        },
        [userId, role, dispatch]
    );

    const shareDocument = useCallback(
        async (documentId?: string, recipients?: string | string[]): Promise<boolean> => {
            if (!documentId) return false;
            setIsSharing(true);
            // A list goes out as one email with every address in "To" (invoices only).
            const resp = await sendDocumentEmail({
                userId,
                userType: role,
                documentId,
                ...(Array.isArray(recipients) ? { emails: recipients } : { email: recipients }),
            });
            const isSent = !!(resp && resp.status);
            if (isSent) {
                dispatch(
                    showToast({ description: 'Email sent successfully.', variant: 'success' })
                );
            } else {
                dispatch(
                    showToast({
                        description: (resp && resp.message) || 'Failed to send email.',
                        variant: 'error',
                    })
                );
            }
            setIsSharing(false);
            return isSent;
        },
        [userId, role, dispatch]
    );

    const markAsCompleted = useCallback(
        async (documentId?: string) => {
            if (!documentId) return;
            setIsMarkingComplete(true);
            const resp = await updateDocumentStatus({
                userId,
                userType: role,
                documentId,
                status: 'COMPLETED',
            });
            if (resp && resp.status) {
                dispatch(
                    showToast({
                        description: 'Sales Order marked as completed',
                        variant: 'success',
                    })
                );
                fetchDocument();
            } else if (resp && !resp.status) {
                dispatch(showToast({ description: resp.message, variant: 'error' }));
            } else {
                dispatch(showToast({ description: 'Failed to update status', variant: 'error' }));
            }
            setIsMarkingComplete(false);
        },
        [userId, role, dispatch, fetchDocument]
    );

    // ─── Invoice-only manual payment history ────────────────────────────────

    const addPayment = useCallback(
        async (values: {
            amount: number;
            paymentMethod: string;
            paymentDate: string;
            referenceId?: string;
            notes?: string;
        }): Promise<boolean> => {
            if (!id) return false;
            const resp = await recordManualPaymentApi({
                userId,
                userType: role,
                invoiceId: id,
                ...values,
            });
            if (resp && resp.status) {
                dispatch(
                    showToast({ description: 'Payment recorded successfully.', variant: 'success' })
                );
                fetchDocument();
                return true;
            }
            if (resp && !resp.status) {
                dispatch(
                    showToast({
                        description: (resp as any).message || 'Failed to record payment.',
                        variant: 'error',
                    })
                );
            }
            return false;
        },
        [id, userId, role, dispatch, fetchDocument]
    );

    const deletePayment = useCallback(
        async (paymentId: number): Promise<boolean> => {
            if (!id) return false;
            const resp = await deleteInvoicePaymentApi({
                userId,
                userType: role,
                invoiceId: id,
                paymentId,
            });
            if (resp && resp.status) {
                dispatch(
                    showToast({ description: 'Payment deleted successfully.', variant: 'success' })
                );
                fetchDocument();
                return true;
            }
            if (resp && !resp.status) {
                dispatch(
                    showToast({
                        description: (resp as any).message || 'Failed to delete payment.',
                        variant: 'error',
                    })
                );
            }
            return false;
        },
        [id, userId, role, dispatch, fetchDocument]
    );

    const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
    const [isSharingReceipt, setIsSharingReceipt] = useState(false);

    const downloadReceipt = useCallback(
        async (paymentId: number): Promise<boolean> => {
            if (!id) return false;
            setIsDownloadingReceipt(true);
            const result = await downloadManualPaymentReceiptApi({
                userId,
                userType: role,
                invoiceId: id,
                paymentId,
            });
            setIsDownloadingReceipt(false);
            if (result) {
                const bufferData = getPdfBufferData(result);
                if (!bufferData) {
                    dispatch(
                        showToast({ description: 'Failed to download receipt.', variant: 'error' })
                    );
                    return false;
                }
                const blob = new Blob([new Uint8Array(bufferData)], { type: 'application/pdf' });
                saveAs(blob, `${result.receiptNo}.pdf`);
                return true;
            }
            dispatch(showToast({ description: 'Failed to download receipt.', variant: 'error' }));
            return false;
        },
        [id, userId, role, dispatch]
    );

    const shareReceipt = useCallback(
        async (paymentId: number): Promise<boolean> => {
            if (!id) return false;
            setIsSharingReceipt(true);
            const result = await sendManualPaymentReceiptEmailApi({
                userId,
                userType: role,
                invoiceId: id,
                paymentId,
            });
            setIsSharingReceipt(false);
            if (result.success) {
                dispatch(
                    showToast({
                        description: 'Receipt sent to customer email.',
                        variant: 'success',
                    })
                );
                return true;
            }
            dispatch(
                showToast({
                    description: result.message || 'Failed to send receipt email.',
                    variant: 'error',
                })
            );
            return false;
        },
        [id, userId, role, dispatch]
    );

    useEffect(() => {
        fetchDocument();
    }, [fetchDocument]);

    return {
        documentData,
        isLoading,
        isPreviewLoading,
        downloadPdf,
        isDownloading,
        shareDocument,
        isSharing,
        markAsCompleted,
        isMarkingComplete,
        documentHtml,
        paymentHistory,
        creditNotes,
        updateCreditNoteStatus,
        addPayment,
        deletePayment,
        downloadReceipt,
        shareReceipt,
        isDownloadingReceipt,
        isSharingReceipt,
        billerName,
        // After a cancel/restore or a credit note is cancelled: status, amount due, preview.
        refetch: fetchDocument,
    };
};

export default useDocumentDetails;
