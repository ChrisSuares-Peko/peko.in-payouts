import { act, renderHook } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { doWalletPayment } from '../../../payments/api';
import usePostpaidEligibility from '../../../paymentsV2/hooks/usePostpaidEligibility';
import useSubscriptionPostpaid from '../../hooks/useSubscriptionPostpaid';

const getUserServicesData = vi.hoisted(() => vi.fn());
const markFailed = vi.hoisted(() => vi.fn());

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { id: 7, role: 'corporate' } } }),
}));
vi.mock('@src/hooks/useUserInfo', () => ({ default: () => ({ getUserServicesData }) }));
vi.mock('react-router-dom', () => ({ useNavigate: vi.fn() }));
vi.mock('../../../payments/api', () => ({ doWalletPayment: vi.fn() }));
vi.mock('../../../paymentsV2/hooks/usePostpaidEligibility', () => ({
    default: vi.fn(() => ({
        enabled: true,
        visible: true,
        state: 'available',
        eligibility: { state: 'available', available: '5000.00' },
        isLoading: false,
        refetch: vi.fn(),
        markFailed,
        clearFailed: vi.fn(),
    })),
}));

const body = {
    accessKey: 'purchase_subscription',
    packageId: 92,
    billingType: 'MONTHLY',
    amount: 1180,
    pgAmount: 1180,
};

describe('useSubscriptionPostpaid', () => {
    const navigate = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as unknown as Mock).mockReturnValue(navigate);
    });

    it('checks Postpaid for plan purchases on the shared Postpaid route', () => {
        renderHook(() => useSubscriptionPostpaid({ amount: 1180, buildBody: () => body }));

        expect(usePostpaidEligibility).toHaveBeenCalledWith({
            accessKey: 'purchase_subscription',
            amount: 1180,
            target: 'payment-gateway/postpaid-payments/payment',
        });
    });

    it('pays with Postpaid, refreshes the services and opens the plans success page', async () => {
        (doWalletPayment as Mock).mockResolvedValue({ corporateTxnId: 1733300000000 });
        const { result } = renderHook(() =>
            useSubscriptionPostpaid({ amount: 1180, buildBody: () => body })
        );

        act(() => result.current.openConfirm());
        await act(async () => {
            await result.current.confirm();
        });

        expect(doWalletPayment).toHaveBeenCalledWith(
            {
                ...body,
                userId: 7,
                userType: 'corporate',
                url: 'payment-gateway/postpaid-payments/payment',
                paymentMode: 'POSTPAID',
                idempotencyKey: expect.any(String),
            },
            expect.any(Function)
        );
        expect(getUserServicesData).toHaveBeenCalled();
        expect(navigate).toHaveBeenCalledWith(
            `/${paths.plans.index}/${paths.plans.paymentsuccess}`
        );
        expect(result.current.isConfirmOpen).toBe(false);
        expect(result.current.isPaying).toBe(false);
    });

    it('shows why Postpaid refused and pays with a fresh key next time', async () => {
        (doWalletPayment as Mock).mockImplementation(async (_payload, onError) => {
            onError({
                status: false,
                message: 'Not enough credit',
                data: { reason: 'INSUFFICIENT_CREDIT' },
            });
            return false;
        });
        const { result } = renderHook(() =>
            useSubscriptionPostpaid({ amount: 1180, buildBody: () => body })
        );

        await act(async () => {
            await result.current.confirm();
        });
        await act(async () => {
            await result.current.confirm();
        });

        expect(markFailed).toHaveBeenCalledWith('INSUFFICIENT_CREDIT');
        expect(navigate).not.toHaveBeenCalled();
        const [first, second] = (doWalletPayment as Mock).mock.calls.map(
            ([sent]) => sent.idempotencyKey
        );
        expect(first).not.toBe(second);
    });
});
