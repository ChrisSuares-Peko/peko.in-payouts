import { useState, useEffect, useCallback } from 'react';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getAllInvoices,
    deleteInvoiceApi,
    getDashboardStats,
    markInvoiceAsPaid,
} from '../api/invoices';
import { DashboardStats } from '../types/dashboard';
import { GetAllInvoicesPayload, GetAllInvoicesResponse } from '../types/invoice';

const useInvoice = (filters: GetAllInvoicesPayload) => {
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const [invoiceList, setInvoiceList] = useState<GetAllInvoicesResponse>();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isStatsLoading, setIsStatsLoading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isMarkingPaid, setIsMarkingPaid] = useState(false);

    const fetchStats = useCallback(async () => {
        setIsStatsLoading(true);
        const resp = await getDashboardStats({ userId: id, userType: role });
        if (resp && resp.status) {
            setStats(resp.data);
        }
        setIsStatsLoading(false);
    }, [id, role]);

    const fetchInvoiceList = useCallback(async () => {
        setIsLoading(true);
        const data = await getAllInvoices({ userId: id, userType: role, ...filters });
        if (!data) {
            dispatch(
                showToast({
                    description: 'Something went wrong while fetching invoices.',
                    variant: 'error',
                })
            );
        } else {
            setInvoiceList(data);
        }
        setIsLoading(false);
    }, [dispatch, id, role, filters]);

    const deleteInvoice = useCallback(
        async (invoiceId: string) => {
            setIsDeleting(true);
            const resp = await deleteInvoiceApi({ userId: id, userType: role, invoiceId });
            if (resp && resp.status) {
                dispatch(showToast({ description: 'Invoice cancelled', variant: 'success' }));
                fetchInvoiceList();
                fetchStats();
            } else if (resp && !resp.status) {
                dispatch(showToast({ description: resp.message, variant: 'error' }));
            }
            setIsDeleting(false);
        },
        [dispatch, fetchInvoiceList, fetchStats, id, role]
    );

    const markAsPaid = useCallback(
        async (
            invoiceId: string,
            details?: { paymentDate?: string; paymentMethod?: string; referenceId?: string }
        ): Promise<boolean> => {
            setIsMarkingPaid(true);
            const success = await markInvoiceAsPaid({
                userId: id,
                userType: role,
                invoiceId,
                ...details,
            });
            if (success) {
                dispatch(showToast({ description: 'Invoice marked as paid', variant: 'success' }));
                // Re-read the row from the server (status, amount paid/due, actions) instead of
                // patching it locally — the local patch set "Paid" (not "PAID") and left the
                // old amount due on screen until a reload.
                fetchInvoiceList();
                fetchStats();
            } else {
                dispatch(
                    showToast({ description: 'Failed to mark invoice as paid', variant: 'error' })
                );
            }
            setIsMarkingPaid(false);
            return success;
        },
        [dispatch, fetchInvoiceList, fetchStats, id, role]
    );

    // After an invoice is cancelled it leaves the list and the stats.
    const refreshInvoices = useCallback(() => {
        fetchInvoiceList();
        fetchStats();
    }, [fetchInvoiceList, fetchStats]);

    useEffect(() => {
        fetchInvoiceList();
    }, [fetchInvoiceList]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    return {
        invoiceList,
        stats,
        isLoading,
        isStatsLoading,
        isDeleting,
        isMarkingPaid,
        deleteInvoice,
        markAsPaid,
        refreshInvoices,
    };
};

export default useInvoice;
