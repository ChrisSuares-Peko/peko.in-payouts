import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    createLeaveType,
    deleteLeaveType,
    getLeaveTypes,
    LeaveType,
    LeaveTypeInput,
    LeaveTypesResponse,
    setLeaveTypeActive,
    updateLeaveType,
} from '../../api/leaveTypes';

const EMPTY: LeaveTypesResponse = {
    leaveTypes: [],
    headcount: 0,
    maternityRequired: false,
    absenceLadderIds: [],
};

// Payroll settings › Leave Policies: the company's leave types and the actions on them.
// Server errors are already toasted by ApiClient, so failures just return false here.
export function useLeaveTypes() {
    const dispatch = useAppDispatch();
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<LeaveTypesResponse>(EMPTY);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const reload = useCallback(async () => {
        setLoading(true);
        const res = await getLeaveTypes({ userId: id, userType: role });
        if (res) setData(res);
        setLoading(false);
    }, [id, role]);

    useEffect(() => {
        reload();
    }, [reload]);

    const toast = useCallback(
        (description: string) => dispatch(showToast({ variant: 'success', description })),
        [dispatch]
    );

    const run = useCallback(
        async <T>(action: () => Promise<T | false>, message: (result: T) => string) => {
            setSaving(true);
            const result = await action();
            setSaving(false);
            if (result === false) return false;
            toast(message(result));
            await reload();
            return result;
        },
        [reload, toast]
    );

    const addType = (input: LeaveTypeInput) =>
        run(
            () => createLeaveType({ userId: id, userType: role, input }),
            (saved: LeaveType) => `${saved.name} added`
        );

    const saveType = (type: LeaveType, input: LeaveTypeInput) =>
        run(
            () =>
                updateLeaveType({
                    userId: id,
                    userType: role,
                    id: type.id,
                    input,
                    updatedAt: type.updatedAt,
                }),
            (saved: LeaveType) => `${saved.name} saved`
        );

    const changeActive = (type: LeaveType, isActive: boolean) =>
        run(
            () => setLeaveTypeActive({ userId: id, userType: role, id: type.id, isActive }),
            (saved: LeaveType) =>
                saved.isActive ? `${saved.name} enabled` : `${saved.name} disabled`
        );

    const removeType = (type: LeaveType) =>
        run(
            () => deleteLeaveType({ userId: id, userType: role, id: type.id }),
            () => `${type.name} deleted`
        );

    return { ...data, loading, saving, reload, addType, saveType, changeActive, removeType };
}
