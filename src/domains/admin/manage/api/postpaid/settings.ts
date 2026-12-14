import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    PostpaidSettingsResponse,
    PostpaidSettingsUpdatePayload,
    PostpaidSettingsUpdateResponse,
} from '../../types/postpaid/settings';

const base = (userType: string, userId: number) => `${userType}/${userId}/postpaid/settings`;

export const getPostpaidSettings = async (userType: string, userId: number) => {
    try {
        const resp: SuccessGenericResponse<PostpaidSettingsResponse> = await ApiClient.get(
            base(userType, userId)
        );
        return resp.data;
    } catch {
        return false;
    }
};

export const updatePostpaidSettings = async (
    userType: string,
    userId: number,
    payload: PostpaidSettingsUpdatePayload
) => {
    try {
        const resp: SuccessGenericResponse<PostpaidSettingsUpdateResponse> = await ApiClient.put(
            base(userType, userId),
            payload
        );
        return resp.data;
    } catch {
        return false;
    }
};
