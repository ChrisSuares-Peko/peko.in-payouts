import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPfCeilingPendingApi, PfCeilingPendingResponse } from '../../api/reviseCtc';

// The EPF wage ceiling went from ₹15,000 to ₹25,000 on 17 Sep 2026 — payroll months from
// September 2026 onwards are the ones it reaches.
const FIRST_AFFECTED = { month: 9, year: 2026 };

export const isPfCeilingMonth = (month: number, year: number) =>
    year > FIRST_AFFECTED.year || (year === FIRST_AFFECTED.year && month >= FIRST_AFFECTED.month);

// Employees the ceiling change affected who still have no CTC revision dated on or after it
// (Review Salary Details strip). Only fetched for a month the change reaches.
export const usePfCeilingPending = (month: number, year: number) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<PfCeilingPendingResponse | null>(null);
    const applies = isPfCeilingMonth(month, year);

    useEffect(() => {
        let cancelled = false;
        setData(null);
        if (!applies || !userId) return undefined;
        getPfCeilingPendingApi({ userId, userType: role }).then(result => {
            if (!cancelled && result.success) setData(result.data);
        });
        return () => {
            cancelled = true;
        };
    }, [applies, userId, role]);

    return applies ? data : null;
};
