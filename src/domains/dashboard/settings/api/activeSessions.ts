import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { ActiveSession } from '../types/activeSessions';

export const getActiveSessions = async (): Promise<ActiveSession[] | false> => {
    try {
        const resp: SuccessGenericResponse<ActiveSession[]> = await ApiClient.get('user/sessions');
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const revokeActiveSession = async (id: string) => {
    try {
        const resp: SuccessGenericResponse<Record<string, never>> = await ApiClient.delete(
            `user/sessions/${id}`
        );
        return resp;
    } catch (err) {
        return false;
    }
};

export const revokeOtherActiveSessions = async () => {
    try {
        const resp: SuccessGenericResponse<{ count: number }> =
            await ApiClient.delete('user/sessions');
        return resp;
    } catch (err) {
        return false;
    }
};
