import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getAllDocuments } from '../../api/documents';
import { GetAllDocumentsPayload, GetAllDocumentsResponse } from '../../types/documents';

// The Cancelled Invoices list — the same invoice listing, filtered to status CANCELLED.
export const useCancelledInvoices = (filters: GetAllDocumentsPayload) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [cancelledList, setCancelledList] = useState<GetAllDocumentsResponse>();
    const [isLoading, setIsLoading] = useState(false);

    const fetchCancelled = useCallback(async () => {
        setIsLoading(true);
        const data = await getAllDocuments({
            userId,
            userType: role,
            ...filters,
            documentType: 'INVOICE',
            status: 'CANCELLED',
        });
        if (data) {
            setCancelledList(data);
        } else {
            dispatch(
                showToast({
                    description: 'Something went wrong while fetching cancelled invoices.',
                    variant: 'error',
                })
            );
        }
        setIsLoading(false);
    }, [dispatch, userId, role, filters]);

    useEffect(() => {
        fetchCancelled();
    }, [fetchCancelled]);

    return { cancelledList, isLoading, refetch: fetchCancelled };
};

// How many invoices are cancelled — the badge on the "Cancelled Invoices" button.
export const useCancelledInvoiceCount = () => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const [count, setCount] = useState(0);

    const fetchCount = useCallback(async () => {
        const data = await getAllDocuments({
            userId,
            userType: role,
            documentType: 'INVOICE',
            status: 'CANCELLED',
            page: 1,
            itemsPerPage: 1,
        });
        if (data) setCount(data.recordsTotal);
    }, [userId, role]);

    useEffect(() => {
        fetchCount();
    }, [fetchCount]);

    return { cancelledCount: count, refetchCancelledCount: fetchCount };
};
