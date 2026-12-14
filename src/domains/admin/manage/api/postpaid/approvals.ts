import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    ApprovalCancelResponse,
    ApprovalDecision,
    ApprovalDecisionResponse,
    PostpaidApprovalsListPayload,
    PostpaidApprovalsListResponse,
} from '../../types/postpaid/approvals';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/approvals`;

export const getPostpaidApprovals = async (payload: UserPayload & PostpaidApprovalsListPayload) => {
    try {
        const resp: SuccessGenericResponse<PostpaidApprovalsListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.status ? { status: payload.status } : {}),
                    ...(payload.type ? { type: payload.type } : {}),
                    ...(typeof payload.mine === 'boolean' ? { mine: payload.mine } : {}),
                },
            }
        );
        return { data: resp.data.rows, recordsTotal: resp.data.count, counts: resp.data.counts };
    } catch {
        return false;
    }
};

export const decidePostpaidApproval = async (
    userType: string,
    userId: number,
    id: string,
    decision: ApprovalDecision,
    comments?: string
) => {
    try {
        const resp: SuccessGenericResponse<ApprovalDecisionResponse> = await ApiClient.post(
            `${base(userType, userId)}/${id}/${decision}`,
            comments ? { comments } : {}
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const cancelPostpaidApproval = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<ApprovalCancelResponse> = await ApiClient.post(
            `${base(userType, userId)}/${id}/cancel`,
            {}
        );
        return resp.data;
    } catch {
        return false;
    }
};
