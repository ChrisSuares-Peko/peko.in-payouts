import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Bulk Revise CTC (Payroll › Employees › Revise CTC). Every revision it saves is the same
// revision the profile's Revise CTC makes — see the payroll service's bulkReviseCtc.js.

const base = ({ userType, userId }: UserPayload) =>
    `${userType}/${userId}/payroll/salary-component/bulk-revision`;

export interface RevisionCandidate {
    employeeId: string;
    name: string;
    employeeCode: string | null;
    departmentId: string | null;
    departmentName: string | null;
    designation: string | null;
    basicMonthly: number | null;
    currentAnnualCTC: number | null;
    // The latest real revision (not the initial hire) — the page marks anyone revised on or
    // after the chosen date.
    latestRevision: { effectiveFrom: string; reason: string | null } | null;
    // PF ceiling preset only: the extra employer PF the ceiling change added, which the CTC
    // rises by so gross stays where it was.
    pfCeiling: { monthlyIncrease: number; annualIncrease: number } | null;
    error: string | null;
}

export interface RevisionCandidatesResponse {
    employees: RevisionCandidate[];
    departments: { id: string; name: string }[];
    designations: string[];
    preset: { type: 'PF_CEILING'; effectiveDate: string; reason: string } | null;
}

export interface BulkRevisionRowInput {
    employeeId: string;
    newAnnualCTC: number;
}

export interface BulkRevisionRequest {
    effectiveDate: string; // YYYY-MM-DD
    reason: string;
    rows: BulkRevisionRowInput[];
}

export interface RevisionArrears {
    amount: number;
    months: number;
    payoutMonth: number;
    payoutYear: number;
}

export interface BulkRevisionPreviewRow {
    employeeId: string;
    name: string;
    employeeCode: string | null;
    newAnnualCTC: number;
    included: boolean;
    excludedReason?: string;
    currentAnnualCTC?: number | null;
    increase?: number | null;
    basicMonthly?: number;
    grossMonthly?: number;
    netTakeHomeMonthly?: number;
    arrears?: RevisionArrears | null;
    notes: { type: 'ESI' | 'ARREARS' | 'WARNING'; text: string }[];
}

export interface BulkRevisionPreviewResponse {
    effectiveDate: string;
    reason: string;
    rows: BulkRevisionPreviewRow[];
    summary: {
        includedCount: number;
        excludedCount: number;
        totalAnnualIncrease: number;
        arrearsCount: number;
        totalArrears: number;
    };
}

export interface BulkRevisionApplyRow {
    employeeId: string;
    name: string;
    employeeCode: string | null;
    newAnnualCTC: number;
    revised: boolean;
    previousAnnualCTC?: number | null;
    increase?: number | null;
    arrears?: RevisionArrears | null;
    error?: string;
}

export interface BulkRevisionApplyResponse {
    effectiveDate: string;
    reason: string;
    revised: BulkRevisionApplyRow[];
    failed: BulkRevisionApplyRow[];
    summary: {
        revisedCount: number;
        failedCount: number;
        totalAnnualIncrease: number;
        arrearsCount: number;
        totalArrears: number;
    };
}

export interface PfCeilingPendingResponse {
    effectiveDate: string;
    reason: string;
    count: number;
    employees: { employeeId: string; name: string }[];
}

type ApiResult<T> = { success: true; data: T } | { success: false; errorMessage: string };

const failure = (err: any, fallback: string): { success: false; errorMessage: string } => ({
    success: false,
    errorMessage: err?.response?.data?.message || fallback,
});

export const getRevisionCandidatesApi = async (
    payload: UserPayload & { preset?: 'PF_CEILING' }
): Promise<ApiResult<RevisionCandidatesResponse>> => {
    try {
        const query = payload.preset ? `?preset=${payload.preset}` : '';
        const res: SuccessGenericResponse<RevisionCandidatesResponse> = await ApiClient.get(
            `${base(payload)}/candidates${query}`
        );
        return { success: true, data: res.data };
    } catch (err: any) {
        return failure(err, 'Failed to load employees');
    }
};

export const getPfCeilingPendingApi = async (
    payload: UserPayload
): Promise<ApiResult<PfCeilingPendingResponse>> => {
    try {
        const res: SuccessGenericResponse<PfCeilingPendingResponse> = await ApiClient.get(
            `${base(payload)}/pf-ceiling-pending`
        );
        return { success: true, data: res.data };
    } catch (err: any) {
        return failure(err, 'Failed to load PF ceiling revisions');
    }
};

export const previewBulkRevisionApi = async (
    payload: UserPayload & BulkRevisionRequest
): Promise<ApiResult<BulkRevisionPreviewResponse>> => {
    try {
        const { effectiveDate, reason, rows } = payload;
        const res: SuccessGenericResponse<BulkRevisionPreviewResponse> = await ApiClient.post(
            `${base(payload)}/preview`,
            { effectiveDate, reason, rows }
        );
        return { success: true, data: res.data };
    } catch (err: any) {
        return failure(err, 'Failed to preview the revisions');
    }
};

export const applyBulkRevisionApi = async (
    payload: UserPayload & BulkRevisionRequest
): Promise<ApiResult<BulkRevisionApplyResponse>> => {
    try {
        const { effectiveDate, reason, rows } = payload;
        const res: SuccessGenericResponse<BulkRevisionApplyResponse> = await ApiClient.post(
            `${base(payload)}/apply`,
            { effectiveDate, reason, rows }
        );
        return { success: true, data: res.data };
    } catch (err: any) {
        return failure(err, 'Failed to revise CTC');
    }
};
