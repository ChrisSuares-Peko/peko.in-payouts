import { AxiosError } from 'axios';

import { ErrorGenericResponse, SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';
import { RootState, store } from '@store/store';

import { CtrlPayRequestError } from './errors';
import { CTRLPAY_SIGN_IN_REQUIRED_EVENT, GENERIC_ERROR_MESSAGE } from '../utils/constants';

const ctrlPayPath = (path: string): string => {
    const { role, id } = (store.getState() as RootState).reducer.auth;
    return `${role}/${id}/officeAndBusiness/ctrlpay/${path}`;
};

const toRequestError = (error: unknown): CtrlPayRequestError => {
    const response = (error as AxiosError<ErrorGenericResponse>)?.response;
    if (response?.status === 401) {
        window.dispatchEvent(new Event(CTRLPAY_SIGN_IN_REQUIRED_EVENT));
    }
    return new CtrlPayRequestError(response?.data?.message || GENERIC_ERROR_MESSAGE, {
        notified: Boolean(response?.data),
        status: response?.status ?? null,
        details: response?.data?.data ?? null,
    });
};

const send = async <T>(request: () => Promise<SuccessGenericResponse<T>>): Promise<T> => {
    try {
        const response = await request();
        return response.data;
    } catch (error) {
        throw toRequestError(error);
    }
};

export const ctrlPayGet = <T>(path: string, params?: object): Promise<T> =>
    send<T>(() => ApiClient.get(ctrlPayPath(path), { params }));

export const ctrlPayPost = <T>(path: string, body: object = {}): Promise<T> =>
    send<T>(() => ApiClient.post(ctrlPayPath(path), body));

export const ctrlPayPatch = <T>(path: string, body: object): Promise<T> =>
    send<T>(() => ApiClient.patch(ctrlPayPath(path), body));

export const ctrlPayDelete = <T>(path: string): Promise<T> =>
    send<T>(() => ApiClient.delete(ctrlPayPath(path)));
