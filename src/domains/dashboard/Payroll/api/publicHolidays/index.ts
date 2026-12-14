import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Payroll settings › Leave Policies › Public holidays. The server checks every rule and its
// messages are toasted by ApiClient, so these return false on error. Dates are "YYYY-MM-DD"
// (Indian calendar dates).

export type PublicHoliday = {
    id: string;
    name: string;
    from: string;
    to: string;
    days: number;
    reminderDate: string | null;
    reminderSent: boolean;
    onWeeklyOff: boolean;
    workingDayCount: number;
};

export type PublicHolidaysYear = {
    year: number;
    holidays: PublicHoliday[];
    holidayCount: number;
    onWorkingDaysCount: number;
    today: string;
};

export type HolidayInput = {
    name: string;
    from: string;
    to: string;
    reminder: string;
};

export type HolidayBulkStatus = 'READY' | 'ALREADY_ADDED' | 'PROBLEM';

export type HolidayBulkRow = HolidayInput & {
    rowNumber: number;
    days: number | null;
    status: HolidayBulkStatus;
    problems: string[];
};

export type HolidayBulkReview = {
    rows: HolidayBulkRow[];
    summary: { ready: number; alreadyAdded: number; problems: number; readyDays: number };
};

const base = ({ userType, userId }: UserPayload) => `${userType}/${userId}/payroll/holiDay/public`;

export const getPublicHolidays = async (payload: UserPayload & { year: number }) => {
    try {
        const res: SuccessGenericResponse<PublicHolidaysYear> = await ApiClient.get(base(payload), {
            params: { year: payload.year },
        });
        return res.data;
    } catch (error) {
        return false;
    }
};

export const createPublicHoliday = async (payload: UserPayload & { input: HolidayInput }) => {
    try {
        const res: SuccessGenericResponse<PublicHoliday> = await ApiClient.post(
            base(payload),
            payload.input
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const updatePublicHoliday = async (
    payload: UserPayload & { id: string; input: HolidayInput }
) => {
    try {
        const res: SuccessGenericResponse<PublicHoliday> = await ApiClient.put(
            `${base(payload)}/${payload.id}`,
            payload.input
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const deletePublicHoliday = async (payload: UserPayload & { id: string }) => {
    try {
        const res: SuccessGenericResponse<{ id: string }> = await ApiClient.delete(
            `${base(payload)}/${payload.id}`
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const getPublicHolidayTemplate = async (payload: UserPayload) => {
    try {
        const res: SuccessGenericResponse<{ buffer: { data: number[] } }> = await ApiClient.get(
            `${base(payload)}/bulk-template`
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const reviewPublicHolidayFile = async (payload: UserPayload & { file: File }) => {
    const formData = new FormData();
    formData.append('file', payload.file, payload.file.name);
    try {
        const res: SuccessGenericResponse<HolidayBulkReview> = await ApiClient.post(
            `${base(payload)}/bulk-review`,
            formData
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const reviewPublicHolidayRows = async (
    payload: UserPayload & { rows: HolidayBulkRow[] }
) => {
    try {
        const res: SuccessGenericResponse<HolidayBulkReview> = await ApiClient.post(
            `${base(payload)}/bulk-review-rows`,
            {
                rows: payload.rows,
            }
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

export const importPublicHolidays = async (payload: UserPayload & { rows: HolidayBulkRow[] }) => {
    try {
        const res: SuccessGenericResponse<{ added: number; addedDays: number; skipped: number }> =
            await ApiClient.post(`${base(payload)}/bulk-import`, { rows: payload.rows });
        return res.data;
    } catch (error) {
        return false;
    }
};
