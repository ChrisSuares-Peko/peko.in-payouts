import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { PostpaidOverview } from '../../types/postpaid/overview';

export const getPostpaidOverview = async (userType: string, userId: number) => {
    try {
        const resp: SuccessGenericResponse<PostpaidOverview> = await ApiClient.get(
            `${userType}/${userId}/postpaid/overview`
        );
        return resp.data;
    } catch {
        return false;
    }
};
