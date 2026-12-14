import { FormDefinition } from '@components/molecular/postpaidForm/types';
import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    CreateOnboardingFormPayload,
    FormFieldUsage,
    OnboardingFormDetail,
    OnboardingFormDetailResponse,
    OnboardingFormsListPayload,
    OnboardingFormsListResponse,
    OnboardingFormTemplate,
    PublishOnboardingFormResponse,
} from '../../types/postpaid/forms';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/forms`;

export const getForms = async (payload: UserPayload & OnboardingFormsListPayload) => {
    try {
        const resp: SuccessGenericResponse<OnboardingFormsListResponse> = await ApiClient.get(
            base(payload.userType, payload.userId),
            {
                params: {
                    page: payload.page,
                    itemsPerPage: payload.itemsPerPage,
                    ...(payload.status ? { status: payload.status } : {}),
                },
            }
        );
        return { data: resp.data.rows, recordsTotal: resp.data.count };
    } catch {
        return false;
    }
};

export const getFormTemplate = async (userType: string, userId: number) => {
    try {
        const resp: SuccessGenericResponse<{ form: OnboardingFormTemplate }> = await ApiClient.get(
            `${base(userType, userId)}/template`
        );
        return resp.data.form;
    } catch {
        return false;
    }
};

export const createForm = async (
    userType: string,
    userId: number,
    payload: CreateOnboardingFormPayload
) => {
    try {
        const resp: SuccessGenericResponse<{ form: OnboardingFormDetail }> = await ApiClient.post(
            base(userType, userId),
            payload
        );
        return resp.data.form;
    } catch {
        return false;
    }
};

export const getForm = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<OnboardingFormDetailResponse> = await ApiClient.get(
            `${base(userType, userId)}/${id}`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const updateForm = async (
    userType: string,
    userId: number,
    id: string,
    definition: FormDefinition
) => {
    try {
        const resp: SuccessGenericResponse<{ formId: string; version: number }> =
            await ApiClient.put(`${base(userType, userId)}/${id}`, definition);
        return resp.data;
    } catch {
        return false;
    }
};

export const getFormUsage = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<{ usage: FormFieldUsage[] }> = await ApiClient.get(
            `${base(userType, userId)}/${id}/usage`
        );
        return resp.data.usage;
    } catch {
        return false;
    }
};

export const publishForm = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<PublishOnboardingFormResponse> = await ApiClient.post(
            `${base(userType, userId)}/${id}/publish`,
            {}
        );
        return resp.data;
    } catch {
        return false;
    }
};
