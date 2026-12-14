import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    createPublicHoliday,
    deletePublicHoliday,
    getPublicHolidays,
    HolidayInput,
    PublicHoliday,
    PublicHolidaysYear,
    updatePublicHoliday,
} from '../../api/publicHolidays';

// Payroll settings › Leave Policies › Public holidays for one year, and the actions on them
// (bulk upload is in useHolidayBulkUpload).
// Server errors are already toasted by ApiClient, so failures just return false here.
export function usePublicHolidays(year: number) {
    const dispatch = useAppDispatch();
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const user = { userId: id, userType: role };
    const [data, setData] = useState<PublicHolidaysYear | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const reload = useCallback(async () => {
        setLoading(true);
        const res = await getPublicHolidays({ userId: id, userType: role, year });
        if (res) setData(res);
        setLoading(false);
    }, [id, role, year]);

    useEffect(() => {
        reload();
    }, [reload]);

    const toast = (description: string) => dispatch(showToast({ variant: 'success', description }));

    const run = async <T>(action: () => Promise<T | false>, message: (result: T) => string) => {
        setSaving(true);
        const result = await action();
        setSaving(false);
        if (result === false) return false;
        toast(message(result));
        await reload();
        return result;
    };

    const addHoliday = (input: HolidayInput) =>
        run(
            () => createPublicHoliday({ ...user, input }),
            (saved: PublicHoliday) => `${saved.name} added`
        );

    const saveHoliday = (holiday: PublicHoliday, input: HolidayInput) =>
        run(
            () => updatePublicHoliday({ ...user, id: holiday.id, input }),
            (saved: PublicHoliday) => `${saved.name} saved`
        );

    const removeHoliday = (holiday: PublicHoliday) =>
        run(
            () => deletePublicHoliday({ ...user, id: holiday.id }),
            () => `${holiday.name} removed`
        );

    return {
        data,
        loading,
        saving,
        reload,
        addHoliday,
        saveHoliday,
        removeHoliday,
    };
}
