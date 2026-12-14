import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    deleteKybDocument,
    getKybStatus,
    saveKybStep,
    submitKyb,
    uploadKybDocument,
} from '../../api';
import { statusOf } from '../fixtures/kyb';

vi.mock('@src/services/config', () => ({
    ApiClient: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    },
}));

const USER = { userType: 'corporate', userId: 12 };
const BASE = 'corporate/12/payment/payment-links/onboarding/kyb';
const LOCKED = statusOf({ status: 'SUBMITTED', editable: false, kybReference: 'KYB0A1B2C3D4E' });

const withoutDetailsAndDocuments = () => {
    const response: Record<string, unknown> = { ...LOCKED };
    delete response.details;
    delete response.documents;
    return response;
};

const FILE = new File(['%PDF'], 'pan.pdf', { type: 'application/pdf' });

const MUTATIONS = [
    {
        name: 'saveKybStep',
        method: 'put' as const,
        call: () => saveKybStep({ ...USER, step: 'address', values: { city: 'Pune' } }),
    },
    {
        name: 'uploadKybDocument',
        method: 'post' as const,
        call: () =>
            uploadKybDocument({ ...USER, documentName: 'PaymentLink_Pan_Card', file: FILE }),
    },
    {
        name: 'deleteKybDocument',
        method: 'delete' as const,
        call: () => deleteKybDocument({ ...USER, documentName: 'PaymentLink_Pan_Card' }),
    },
    {
        name: 'submitKyb',
        method: 'post' as const,
        call: () => submitKyb({ ...USER, documentDetails: {} }),
    },
];

describe('payment links KYB api', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getKybStatus', () => {
        it('fills in the details and documents a response leaves out', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: withoutDetailsAndDocuments() });

            expect(await getKybStatus(USER)).toEqual(LOCKED);
            expect(ApiClient.get).toHaveBeenCalledWith(BASE);
        });

        it('returns false for a response that is not a KYB status', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { onboardingStatus: 'DONE' } });

            expect(await getKybStatus(USER)).toBe(false);
        });

        it('returns false when the request fails', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('Network Error'));

            expect(await getKybStatus(USER)).toBe(false);
        });
    });

    describe.each(MUTATIONS)('$name', ({ method, call }) => {
        it('returns the status with the parts a response leaves out filled in', async () => {
            (ApiClient[method] as Mock).mockResolvedValue({ data: withoutDetailsAndDocuments() });

            expect(await call()).toEqual(LOCKED);
        });

        it('returns false for a response that is not a KYB status', async () => {
            (ApiClient[method] as Mock).mockResolvedValue({ data: null });

            expect(await call()).toBe(false);
        });

        it('returns false when the request fails', async () => {
            (ApiClient[method] as Mock).mockRejectedValue(new Error('Network Error'));

            expect(await call()).toBe(false);
        });
    });
});
