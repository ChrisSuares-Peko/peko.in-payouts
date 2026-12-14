import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getEssVisibility } from '../api/payslips';

// Starts hidden and stays hidden if the call fails, so My Pay never flashes on screen for a
// company that has it switched off.
export const useEssVisibility = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [myPayEnabled, setMyPayEnabled] = useState(false);
    const [payslipsEnabled, setPayslipsEnabled] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setLoading(true);
        getEssVisibility({ userType: role, userId: id }).then(data => {
            if (!active) return;
            setMyPayEnabled(data ? data.myPayEnabled : false);
            setPayslipsEnabled(data ? data.payslipsEnabled : false);
            setLoading(false);
        });
        return () => {
            active = false;
        };
    }, [role, id]);

    return { myPayEnabled, payslipsEnabled, loading };
};
