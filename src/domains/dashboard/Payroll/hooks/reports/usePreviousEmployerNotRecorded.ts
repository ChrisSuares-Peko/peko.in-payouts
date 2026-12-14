import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPreviousEmployerNotRecorded } from '../../api/employeeSalaryApi/employeeSalary';
import { PreviousEmployerNotRecorded } from '../../types/salaryProfileTypes/employeeSalaryTable';

// New Tax Regime joiners on the month's payroll with neither a previous employer's figures
// nor a "No previous employer" confirmation — the yellow strip on Run Payroll › Review
// Salary Details and Reports & Forms › TDS. refresh() after a save in the TDS drawer.
export const usePreviousEmployerNotRecorded = (month: number, year: number) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<PreviousEmployerNotRecorded | null>(null);

    const refresh = useCallback(async () => {
        if (!userId || !month || !year) {
            setData(null);
            return;
        }
        const result = await getPreviousEmployerNotRecorded({ userId, userType: role, month, year });
        setData(result || null);
    }, [userId, role, month, year]);

    useEffect(() => {
        let cancelled = false;
        setData(null);
        if (!userId || !month || !year) return undefined;
        getPreviousEmployerNotRecorded({ userId, userType: role, month, year }).then(result => {
            if (!cancelled) setData(result || null);
        });
        return () => {
            cancelled = true;
        };
    }, [userId, role, month, year]);

    return { data, refresh };
};
