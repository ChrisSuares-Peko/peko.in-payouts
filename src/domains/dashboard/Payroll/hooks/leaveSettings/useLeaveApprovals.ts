import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getLeaveApprovals,
    LeaveApprovals,
    LeaveApprovalsResponse,
    saveLeaveApprovals,
} from '../../api/leaveApprovals';

// Payroll settings › Leave Policies › Approvals: load and save who approves leave.
export function useLeaveApprovals() {
    const dispatch = useAppDispatch();
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<LeaveApprovalsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const reload = useCallback(async () => {
        setLoading(true);
        const res = await getLeaveApprovals({ userId: id, userType: role });
        if (res) setData(res);
        setLoading(false);
    }, [id, role]);

    useEffect(() => {
        reload();
    }, [reload]);

    const save = async (approvals: LeaveApprovals) => {
        setSaving(true);
        const res = await saveLeaveApprovals({
            userId: id,
            userType: role,
            approvals,
            savedAt: data?.savedAt ?? null,
        });
        setSaving(false);
        if (!res) return false;
        setData(res);
        dispatch(showToast({ variant: 'success', description: 'Leave approvals saved.' }));
        return res;
    };

    return { data, loading, saving, reload, save };
}
