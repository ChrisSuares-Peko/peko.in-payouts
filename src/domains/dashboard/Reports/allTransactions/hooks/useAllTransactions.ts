import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAllTransactions } from '../api';
import { AllTransactionEntry, AllTransactionFilters } from '../types';

const useAllTransactions = (initialFilters: AllTransactionFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [filters, setFilters] = useState<AllTransactionFilters>(initialFilters);
    const [entries, setEntries] = useState<AllTransactionEntry[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setLoading(true);
        getAllTransactions({ userId: id, userType: role, ...filters }).then(data => {
            if (!active) return;
            setEntries(data ? data.entries : []);
            setTotal(data ? data.recordsTotal : 0);
            setLoading(false);
        });
        return () => {
            active = false;
        };
    }, [id, role, filters]);

    return { filters, setFilters, entries, total, loading };
};

export default useAllTransactions;
