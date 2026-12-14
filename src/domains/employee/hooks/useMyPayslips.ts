import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getMyPayslips } from '../api/payslips';
import { PayslipRow } from '../types';

// `enabled` is false while payslips are switched off for the company — nothing is fetched.
export const useMyPayslips = (year: string, enabled = true) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<PayslipRow[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!enabled) {
            setRows([]);
            return;
        }
        setLoading(true);
        getMyPayslips({ userType: role, userId: id }, { year }).then(data => {
            setRows(data ? data.rows : []);
            setLoading(false);
        });
    }, [role, id, year, enabled]);

    return { rows, loading };
};
