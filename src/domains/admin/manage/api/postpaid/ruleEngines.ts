import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    CreateRuleEnginePayload,
    LinkableFieldsResponse,
    PublishRuleEngineResponse,
    RuleEngineAnswers,
    RuleEngineConfig,
    RuleEngineDetail,
    RuleEngineDetailResponse,
    RuleEnginesListPayload,
    RuleEnginesListResponse,
    RuleEngineTestResponse,
    TestSource,
} from '../../types/postpaid/ruleEngines';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/rule-engines`;

export const getRuleEngines = async (payload: UserPayload & RuleEnginesListPayload) => {
    try {
        const resp: SuccessGenericResponse<RuleEnginesListResponse> = await ApiClient.get(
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

export const getRuleEngineTemplate = async (userType: string, userId: number) => {
    try {
        const resp: SuccessGenericResponse<{ config: RuleEngineConfig }> = await ApiClient.get(
            `${base(userType, userId)}/template`
        );
        return resp.data.config;
    } catch {
        return false;
    }
};

export const getLinkableFields = async (userType: string, userId: number) => {
    try {
        const resp: SuccessGenericResponse<LinkableFieldsResponse> = await ApiClient.get(
            `${base(userType, userId)}/fields`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const createRuleEngine = async (
    userType: string,
    userId: number,
    payload: CreateRuleEnginePayload
) => {
    try {
        const resp: SuccessGenericResponse<{ ruleEngine: RuleEngineDetail }> = await ApiClient.post(
            base(userType, userId),
            payload
        );
        return resp.data.ruleEngine;
    } catch {
        return false;
    }
};

export const getRuleEngine = async (userType: string, userId: number, id: string) => {
    try {
        const resp: SuccessGenericResponse<RuleEngineDetailResponse> = await ApiClient.get(
            `${base(userType, userId)}/${id}`
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const saveRuleEngineDraft = async (
    userType: string,
    userId: number,
    id: string,
    draftConfig: RuleEngineConfig
) => {
    try {
        const resp: SuccessGenericResponse<{
            ruleEngineId: string;
            draftConfig: RuleEngineConfig;
        }> = await ApiClient.put(`${base(userType, userId)}/${id}/draft`, { draftConfig });
        return resp.data;
    } catch {
        return false;
    }
};

export const publishRuleEngine = async (
    userType: string,
    userId: number,
    id: string,
    makeDefault: boolean
) => {
    try {
        const resp: SuccessGenericResponse<PublishRuleEngineResponse> = await ApiClient.post(
            `${base(userType, userId)}/${id}/publish`,
            { makeDefault }
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const testRuleEngine = async (
    userType: string,
    userId: number,
    id: string,
    answers: RuleEngineAnswers,
    source: TestSource
) => {
    try {
        const resp: SuccessGenericResponse<RuleEngineTestResponse> = await ApiClient.post(
            `${base(userType, userId)}/${id}/test`,
            { answers, source }
        );
        return resp.data;
    } catch {
        return false;
    }
};
