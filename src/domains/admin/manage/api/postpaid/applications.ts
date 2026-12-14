import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    AdminApplicationDocument,
    ApplicationDocumentStatus,
    ApplicationsListPayload,
    ApplicationsListResponse,
    ApproveOutcome,
    AssessmentOutcome,
    DocumentFile,
    PostpaidApplicationDetail,
    RequestInfoValues,
    ReviewAction,
    ReviewApplicationResponse,
} from '../../types/postpaid/applications';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/applications`;

export const getApplications = async (payload: UserPayload & ApplicationsListPayload) => {
    try {
        const resp: SuccessGenericResponse<ApplicationsListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.status ? { status: payload.status } : {}),
                    ...(payload.searchText ? { searchText: payload.searchText } : {}),
                    ...(payload.sort ? { sort: payload.sort } : {}),
                },
            }
        );
        return { data: resp.data.rows, recordsTotal: resp.data.count, counts: resp.data.counts };
    } catch {
        return false;
    }
};

export const getApplication = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<{ application: PostpaidApplicationDetail }> =
            await ApiClient.get(`${base(userType, userId)}/${id}`);
        return resp.data.application;
    } catch {
        return false;
    }
};

export const reviewApplication = async (
    userType: string,
    userId: number,
    id: string,
    payload: { action: ReviewAction; remarks: string }
) => {
    try {
        const resp: SuccessGenericResponse<ReviewApplicationResponse> = await ApiClient.put(
            `${base(userType, userId)}/${id}/review`,
            payload
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const requestInfo = async (
    userType: string,
    userId: number,
    id: string,
    payload: RequestInfoValues
) => {
    try {
        const resp: SuccessGenericResponse<ReviewApplicationResponse> = await ApiClient.post(
            `${base(userType, userId)}/${id}/request-info`,
            payload
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const reviewDocument = async (
    userType: string,
    userId: number,
    id: string,
    documentId: string,
    payload: { status: ApplicationDocumentStatus; remarks: string }
) => {
    try {
        const resp: SuccessGenericResponse<{ document: AdminApplicationDocument }> =
            await ApiClient.put(`${base(userType, userId)}/${id}/documents/${documentId}`, payload);
        return resp.data.document;
    } catch {
        return false;
    }
};

export const assessApplication = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<AssessmentOutcome> = await ApiClient.post(
            `${base(userType, userId)}/${id}/assess`,
            {}
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const approveApplication = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<ApproveOutcome> = await ApiClient.post(
            `${base(userType, userId)}/${id}/approve`,
            {}
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const getDocumentFile = async (
    userType: string,
    userId: number,
    id: string,
    documentId: string
) => {
    try {
        const resp: SuccessGenericResponse<DocumentFile> = await ApiClient.get(
            `${base(userType, userId)}/${id}/documents/${documentId}/file`
        );
        return resp.data;
    } catch {
        return false;
    }
};
