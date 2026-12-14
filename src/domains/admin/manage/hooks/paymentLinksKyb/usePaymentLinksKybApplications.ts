import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import {
    getPaymentLinksKybApplications,
    getPaymentLinksKybSummary,
} from '../../api/paymentLinksKyb';
import {
    PaymentLinksKybFilters,
    PaymentLinksKybRow,
    PaymentLinksKybSummary,
} from '../../types/paymentLinksKyb';

const usePaymentLinksKybApplications = (filters: PaymentLinksKybFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const user = useMemo(() => ({ userId: id, userType: role }), [id, role]);
    const { searchText, status, page, itemsPerPage } = filters;

    const [rows, setRows] = useState<PaymentLinksKybRow[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [summary, setSummary] = useState<PaymentLinksKybSummary | null>(null);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const latestListRequest = useRef(0);
    const latestSummaryRequest = useRef(0);

    const loadApplications = useCallback(
        async (silent: boolean) => {
            latestListRequest.current += 1;
            const requestId = latestListRequest.current;
            if (!silent) {
                setIsLoading(true);
                setLoadFailed(false);
            }
            const response = await getPaymentLinksKybApplications(user, {
                searchText,
                status,
                page,
                itemsPerPage,
            });
            if (requestId !== latestListRequest.current) return;
            if (response) {
                setRows(response.data);
                setCount(response.recordsTotal);
                setLoadFailed(false);
            } else if (!silent) {
                setRows([]);
                setCount(0);
                setLoadFailed(true);
            }
            setIsLoading(false);
        },
        [user, searchText, status, page, itemsPerPage]
    );

    const loadSummary = useCallback(async () => {
        latestSummaryRequest.current += 1;
        const requestId = latestSummaryRequest.current;
        const response = await getPaymentLinksKybSummary(user);
        if (requestId !== latestSummaryRequest.current) return;
        if (response) setSummary(response);
        setSummaryLoading(false);
    }, [user]);

    useEffect(() => {
        loadApplications(false);
    }, [loadApplications]);

    useEffect(() => {
        loadSummary();
    }, [loadSummary]);

    const reload = useCallback(() => loadApplications(false), [loadApplications]);

    const refresh = useCallback(() => {
        loadApplications(true);
        loadSummary();
    }, [loadApplications, loadSummary]);

    return { rows, count, isLoading, loadFailed, summary, summaryLoading, reload, refresh };
};

export default usePaymentLinksKybApplications;
