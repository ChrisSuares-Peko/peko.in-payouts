import { useCallback, useEffect, useRef, useState } from 'react';

import type { Dayjs } from 'dayjs';

import { useAppSelector } from '@src/hooks/store';
import useDebounce from '@src/hooks/useDebounce';

import { getPaymentLinksList } from '../api';
import { PaymentLinkListItem } from '../types/paymentLinkTypes';

export const PAYMENT_LINKS_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 500;

export type PaymentLinksDateRange = [Dayjs, Dayjs] | null;

const useGetPaymentLinksList = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [links, setLinks] = useState<PaymentLinkListItem[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [dateRange, setDateRange] = useState<PaymentLinksDateRange>(null);
    const debouncedSearch = useDebounce(search, SEARCH_DEBOUNCE_MS);
    const latestRequest = useRef(0);

    const fetchLinks = useCallback(async () => {
        latestRequest.current += 1;
        const request = latestRequest.current;
        setIsLoading(true);
        const data = await getPaymentLinksList({
            userId: id,
            userType: role,
            page,
            limit: PAYMENT_LINKS_PAGE_SIZE,
            status: statusFilter || undefined,
            type: typeFilter || undefined,
            search: debouncedSearch.trim() || undefined,
            startDate: dateRange ? dateRange[0].startOf('day').toISOString() : undefined,
            endDate: dateRange ? dateRange[1].endOf('day').toISOString() : undefined,
        });
        if (request !== latestRequest.current) return;
        if (data) {
            setLinks(Array.isArray(data.rows) ? data.rows : []);
            setTotal(Number(data.count) || 0);
        }
        setIsLoading(false);
    }, [id, role, page, statusFilter, typeFilter, debouncedSearch, dateRange]);

    useEffect(() => {
        fetchLinks();
    }, [fetchLinks]);

    const withFirstPage =
        <T>(setter: (value: T) => void) =>
        (value: T) => {
            setter(value);
            setPage(1);
        };

    return {
        isLoading,
        links,
        total,
        page,
        setPage,
        search,
        changeSearch: withFirstPage(setSearch),
        statusFilter,
        changeStatusFilter: withFirstPage(setStatusFilter),
        typeFilter,
        changeTypeFilter: withFirstPage(setTypeFilter),
        dateRange,
        changeDateRange: withFirstPage(setDateRange),
    };
};

export default useGetPaymentLinksList;
