import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getBills } from '../api';
import { BillEntry, BillFilters } from '../types';

const useBills = (initialFilters: BillFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [filters, setFilters] = useState<BillFilters>(initialFilters);
    const [entries, setEntries] = useState<BillEntry[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setLoading(true);
        getBills({ userId: id, userType: role, ...filters }).then(data => {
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

export default useBills;
