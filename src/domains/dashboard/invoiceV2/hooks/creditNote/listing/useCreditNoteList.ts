import { useCallback, useEffect, useState } from 'react';

import { message } from 'antd';
import { useNavigate } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { paths } from '@src/routes/paths';

import {
    getAllCreditNotesApi,
    getCreditNoteDashboardApi,
    updateCreditNoteStatusApi,
} from '../../../api/invoices';
import {
    CreditNoteDashboard,
    EditableCreditNoteStatus,
    GetAllCreditNotesResponse,
} from '../../../types/creditNote';

const useCreditNoteList = () => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const navigate = useNavigate();

    const [filters, setFilters] = useState({
        page: 1,
        itemsPerPage: 10,
        searchText: '',
        // No date range by default: the list starts with all credit notes, like the all-time cards.
        startDate: '',
        endDate: '',
        status: '',
    });

    const { searchText, updateSearchText } = useDebounceSearch(setFilters);

    const [creditNotes, setCreditNotes] = useState<GetAllCreditNotesResponse | null>(null);
    const [dashboard, setDashboard] = useState<CreditNoteDashboard | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDashboardLoading, setIsDashboardLoading] = useState(false);

    const fetchDashboard = useCallback(async () => {
        setIsDashboardLoading(true);
        const data = await getCreditNoteDashboardApi({ userId, userType: role });
        if (data) setDashboard(data);
        setIsDashboardLoading(false);
    }, [userId, role]);

    const fetchList = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getAllCreditNotesApi({
                userId,
                userType: role,
                ...filters,
                includeCancelled: true,
            });
            if (data) setCreditNotes(data);
            else message.error('Something went wrong. Please try again.');
        } catch {
            message.error('Something went wrong. Please try again.');
        }
        setIsLoading(false);
    }, [userId, role, filters]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    const handleDateRange = (_: any, [start, end]: [string, string]) => {
        setFilters(prev => ({ ...prev, startDate: start || '', endDate: end || '', page: 1 }));
    };

    const handlePageChange = (page: number, itemsPerPage: number) => {
        setFilters(prev => ({ ...prev, page, itemsPerPage }));
    };

    const goToCreate = () => {
        navigate(`/${paths.invoice.index}/credit-notes/create`);
    };

    const updateStatus = useCallback(
        async (creditNoteId: string, status: EditableCreditNoteStatus): Promise<boolean> => {
            const resp = await updateCreditNoteStatusApi({
                userId,
                userType: role,
                invoiceId: creditNoteId,
                status,
            });
            if (resp && resp.status) {
                fetchList();
                return true;
            }
            message.error((resp as any)?.message || 'Failed to update credit note status.');
            return false;
        },
        [userId, role, fetchList]
    );

    // A cancelled credit note stays listed (locked pill) but leaves the dashboard totals.
    const refreshAfterCancel = useCallback(() => {
        fetchList();
        fetchDashboard();
    }, [fetchList, fetchDashboard]);

    return {
        creditNotes,
        dashboard,
        isLoading,
        isDashboardLoading,
        filters,
        searchText,
        updateSearchText,
        handleDateRange,
        handlePageChange,
        goToCreate,
        updateStatus,
        refreshAfterCancel,
    };
};

export default useCreditNoteList;
