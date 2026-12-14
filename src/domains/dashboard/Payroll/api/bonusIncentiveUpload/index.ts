import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Bonus & Incentives › Bulk upload (Payroll › Salary Details). The payroll service keeps each
// upload (services/bonusIncentiveBulkUpload.js), so the preview page reloads it by id.

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/payroll/bonus-incentive-upload`;

export interface BonusIncentiveUploadRow {
    rowNumber: number;
    employeeCode: string;
    employee: string | null;
    employeeName: string;
    typeText: string;
    type: string | null;
    name: string;
    amountText: string;
    amount: number | null;
    status: 'READY' | 'ERROR';
    // Why the row is left out.
    reasons: string[];
    // Shown on a ready row, e.g. "More than the monthly gross".
    notes: string[];
    added: boolean;
}

export interface BonusIncentiveUpload {
    id: string;
    month: number;
    year: number;
    fileName: string;
    status: 'PREVIEW' | 'ADDING' | 'ADDED';
    rows: BonusIncentiveUploadRow[];
    result: { addedCount: number; leftOutCount: number; addedAt: string | null };
    createdAt: string;
}

export const getBonusIncentiveTemplate = async (
    payload: UserPayload & { month: number; year: number }
) => {
    try {
        const res: SuccessGenericResponse<{ buffer: { data: number[] }; fileName: string; employeeCount: number }> =
            await ApiClient.get(`${base(payload)}/template`, {
                params: { month: payload.month, year: payload.year },
            });
        return res.data;
    } catch (error) {
        return false;
    }
};

// { upload } on success; { fileError } for a problem with the file itself, which the pop-up
// shows under "Upload New" (the server answers it silently, without a toast).
export const uploadBonusIncentiveFile = async (
    payload: UserPayload & { month: number; year: number; file: File }
): Promise<{ upload?: BonusIncentiveUpload; fileError?: string }> => {
    try {
        const formData = new FormData();
        formData.append('file', payload.file, payload.file.name);
        formData.append('month', String(payload.month));
        formData.append('year', String(payload.year));
        const res: SuccessGenericResponse<BonusIncentiveUpload> = await ApiClient.post(
            `${base(payload)}/preview`,
            formData
        );
        return { upload: res.data };
    } catch (error: any) {
        const data = error?.response?.data;
        if (data?.data?.field === 'file' && data?.message) return { fileError: data.message };
        return {};
    }
};

// The employee's monthly gross for a month (0 when unknown) — the single Bonus / Incentive
// form asks once before saving an amount above it.
export const getEmployeeMonthlyGross = async (
    payload: UserPayload & { employeeId: string; month: number; year: number }
) => {
    try {
        const res: SuccessGenericResponse<{ monthlyGross: number }> = await ApiClient.get(
            `${base(payload)}/monthly-gross`,
            { params: { employeeId: payload.employeeId, month: payload.month, year: payload.year } }
        );
        return Number(res.data?.monthlyGross) || 0;
    } catch (error) {
        return 0;
    }
};

export const getBonusIncentiveUpload = async (payload: UserPayload & { uploadId: string }) => {
    try {
        const res: SuccessGenericResponse<BonusIncentiveUpload> = await ApiClient.get(
            `${base(payload)}/${payload.uploadId}`
        );
        return res.data;
    } catch (error) {
        return false;
    }
};

// The upload as saved after Add Payments; when nothing could be added the server answers
// with an error (already toasted) and the re-checked upload, returned here too.
export const addBonusIncentivePayments = async (
    payload: UserPayload & { uploadId: string }
): Promise<{ upload?: BonusIncentiveUpload; ok: boolean }> => {
    try {
        const res: SuccessGenericResponse<BonusIncentiveUpload> = await ApiClient.post(
            `${base(payload)}/${payload.uploadId}/add`
        );
        return { upload: res.data, ok: true };
    } catch (error: any) {
        const upload = error?.response?.data?.data;
        return { upload: upload?.rows ? upload : undefined, ok: false };
    }
};
