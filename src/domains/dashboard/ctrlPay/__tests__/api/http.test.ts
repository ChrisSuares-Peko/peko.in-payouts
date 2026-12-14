import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { CtrlPayRequestError } from '../../api/errors';
import { ctrlPayDelete, ctrlPayGet, ctrlPayPost } from '../../api/http';
import { CTRLPAY_SIGN_IN_REQUIRED_EVENT, GENERIC_ERROR_MESSAGE } from '../../utils/constants';

vi.mock('@store/store', () => ({
    store: { getState: () => ({ reducer: { auth: { role: 'corporate', id: 501 } } }) },
}));
vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const client = vi.mocked(ApiClient);

const axiosFailure = (status: number, data?: object) =>
    Object.assign(new Error('Request failed'), { response: { status, data } });

beforeEach(() => {
    vi.clearAllMocks();
});

describe('CTRLPay HTTP helper', () => {
    it('calls the officeAndBusiness CTRLPay routes for the signed-in account and unwraps data', async () => {
        client.get.mockResolvedValue({
            status: true,
            message: 'Success',
            responseCode: '000',
            data: { connected: true },
        });

        expect(await ctrlPayGet('status', { page: 1 })).toEqual({ connected: true });
        expect(client.get).toHaveBeenCalledWith('corporate/501/officeAndBusiness/ctrlpay/status', {
            params: { page: 1 },
        });
    });

    it('posts and deletes on the same base path', async () => {
        client.post.mockResolvedValue({ data: { status: 'CKYC_BULK_PENDING' } });
        client.delete.mockResolvedValue({ data: { removed: true } });

        await ctrlPayPost('onboarding/pan-search', { pan: 'AAFCV4821K', mobile: '9820012345' });
        await ctrlPayDelete('wallet/sender-accounts/123456789012');

        expect(client.post).toHaveBeenCalledWith(
            'corporate/501/officeAndBusiness/ctrlpay/onboarding/pan-search',
            { pan: 'AAFCV4821K', mobile: '9820012345' }
        );
        expect(client.delete).toHaveBeenCalledWith(
            'corporate/501/officeAndBusiness/ctrlpay/wallet/sender-accounts/123456789012'
        );
    });

    it('marks a server error as already announced, since the interceptor showed it', async () => {
        client.post.mockRejectedValue(
            axiosFailure(409, { message: 'This bank account is already whitelisted.' })
        );

        const error = await ctrlPayPost('wallet/sender-accounts').catch(caught => caught);

        expect(error).toBeInstanceOf(CtrlPayRequestError);
        expect(error).toMatchObject({
            message: 'This bank account is already whitelisted.',
            notified: true,
            status: 409,
        });
    });

    it('raises the sign-in-required event on a 401', async () => {
        const listener = vi.fn();
        window.addEventListener(CTRLPAY_SIGN_IN_REQUIRED_EVENT, listener);
        client.get.mockRejectedValue(
            axiosFailure(401, { message: 'Sign in to CTRLPay to continue.' })
        );

        await expect(ctrlPayGet('wallet/overview')).rejects.toMatchObject({ status: 401 });

        expect(listener).toHaveBeenCalledTimes(1);
        window.removeEventListener(CTRLPAY_SIGN_IN_REQUIRED_EVENT, listener);
    });

    it('leaves a network failure for the caller to announce, with the generic message', async () => {
        client.get.mockRejectedValue(new Error('Network Error'));

        await expect(ctrlPayGet('status')).rejects.toMatchObject({
            message: GENERIC_ERROR_MESSAGE,
            notified: false,
            status: null,
        });
    });
});
