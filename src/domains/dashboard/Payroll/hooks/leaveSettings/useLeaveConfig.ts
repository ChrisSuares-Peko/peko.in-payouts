import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getLeaveConfig,
    LeaveConfig,
    LeaveConfigResponse,
    saveLeaveConfig,
} from '../../api/leaveConfig';

// Payroll settings › Leave Policies › Configuration: load and save the company's leave rules.
export function useLeaveConfig() {
    const dispatch = useAppDispatch();
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<LeaveConfigResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const reload = useCallback(async () => {
        setLoading(true);
        const res = await getLeaveConfig({ userId: id, userType: role });
        if (res) setData(res);
        setLoading(false);
    }, [id, role]);

    useEffect(() => {
        reload();
    }, [reload]);

    const save = async (config: LeaveConfig) => {
        setSaving(true);
        const res = await saveLeaveConfig({
            userId: id,
            userType: role,
            config,
            savedAt: data?.savedAt ?? null,
        });
        setSaving(false);
        if (!res) return false;
        setData(res);
        dispatch(showToast({ variant: 'success', description: 'Leave configuration saved.' }));
        return res;
    };

    return { data, loading, saving, reload, save };
}
