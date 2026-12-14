import { useState, useEffect, useCallback } from 'react';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { deleteDocumentApi, getAllDocuments, markDocumentAsPaid } from '../../api/documents';
import { DocumentType, GetAllDocuments, GetAllDocumentsPayload } from '../../types/documents';

const useDocumentList = (filters: GetAllDocumentsPayload, documentType: DocumentType) => {
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const [list, setList] = useState<GetAllDocuments>();
    const [isLoading, setIsLoading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isMarkingPaid, setIsMarkingPaid] = useState(false);

    const fetchList = useCallback(async () => {
        setIsLoading(true);
        const data = await getAllDocuments({
            userId: id,
            userType: role,
            ...filters,
            documentType,
        });
        if (!data) {
            dispatch(
                showToast({
                    description: 'Something went wrong while fetching documents.',
                    variant: 'error',
                })
            );
        } else {
            setList({
                DocumentData: data.invoiceData.map(row => ({
                    id: row.id,
                    prefix: row.prefix,
                    documentNumber: row.invoiceNumber,
                    name: row.name,
                    phoneNumber: row.phoneNumber,
                    createdAt: row.createdAt,
                    totalAmount: row.totalAmount,
                    currency: row.currency,
                    transactionType: row.invoiceType,
                    documentType: row.documentType,
                    status: row.status,
                    documentDate: row.invoiceDate,
                    dueDate: row.dueDate,
                    amountDue: row.amountDue,
                    amountPaid: row.amountPaid,
                    isCreditNoteCreated: row.isCreditNoteCreated,
                    recurring: row.recurring,
                    originalTotalAmount: row.originalTotalAmount ?? undefined,
                    originalAmountDue: row.originalAmountDue ?? undefined,
                    cashSale: row.cashSale,
                    gstNumber: row.gstNumber,
                    eInvoiceId: row.eInvoiceId ?? null,
                    cancelReason: row.cancelReason ?? null,
                    cancelRemark: row.cancelRemark ?? null,
                    cancelledAt: row.cancelledAt ?? null,
                    updatedAt: row.updatedAt,
                })),
                recordsTotal: data.recordsTotal,
            });
        }
        setIsLoading(false);
    }, [dispatch, id, role, filters, documentType]);

    // Quotations / sales orders only: an invoice can't be deleted, it's cancelled instead.
    const deleteDocument = useCallback(
        async (documentId: string) => {
            setIsDeleting(true);
            const resp = await deleteDocumentApi({ userId: id, userType: role, documentId });
            if (resp && resp.status) {
                dispatch(
                    showToast({ description: 'Document deleted successfully', variant: 'success' })
                );
                fetchList();
            } else if (resp && !resp.status) {
                dispatch(showToast({ description: resp.message, variant: 'error' }));
            }
            setIsDeleting(false);
        },
        [dispatch, fetchList, id, role]
    );

    // Records the balance due as one payment, with the date / method / reference from the dialog.
    const markAsPaid = useCallback(
        async (
            documentId: string,
            details?: { paymentDate?: string; paymentMethod?: string; referenceId?: string }
        ): Promise<boolean> => {
            setIsMarkingPaid(true);
            const success = await markDocumentAsPaid({
                userId: id,
                userType: role,
                documentId,
                ...details,
            });
            if (success) {
                dispatch(showToast({ description: 'Invoice marked as paid', variant: 'success' }));
                // Re-read the row from the server (status, amount paid/due, actions) instead of
                // patching it locally.
                fetchList();
            } else {
                dispatch(
                    showToast({ description: 'Failed to mark invoice as paid', variant: 'error' })
                );
            }
            setIsMarkingPaid(false);
            return success;
        },
        [dispatch, fetchList, id, role]
    );

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    return {
        list,
        isLoading,
        isDeleting,
        isMarkingPaid,
        refreshList: fetchList,
        deleteDocument,
        markAsPaid,
    };
};

export default useDocumentList;
