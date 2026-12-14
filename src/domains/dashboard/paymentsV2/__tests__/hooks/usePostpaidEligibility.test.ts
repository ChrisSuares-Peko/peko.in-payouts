import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidEligibility } from '../../../postpaid/api/postpaidApi';
import usePostpaidEligibility from '../../hooks/usePostpaidEligibility';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn() }));
vi.mock('../../../postpaid/api/postpaidApi', () => ({ getPostpaidEligibility: vi.fn() }));

const TARGET = 'payment/electricity/payment';

const givenServices = (data: unknown[], planKeys: string[] = ['postpaid']) =>
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 7 },
                services: { services: { data } },
                subscriptions: { services: { userAccessibleServices: planKeys } },
            },
        })
    );

describe('usePostpaidEligibility', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('stays off and never calls the service when Postpaid is not granted', () => {
        givenServices([{ label: 'Utility Payments', hasAccess: true }]);

        const { result } = renderHook(() =>
            usePostpaidEligibility({ accessKey: 'bbps_utility_electricity', amount: 100 })
        );

        expect(result.current.enabled).toBe(false);
        expect(getPostpaidEligibility).not.toHaveBeenCalled();
    });

    it('stays off when the company plan has no Peko Postpaid cashback', async () => {
        givenServices([{ label: 'Postpaid', hasAccess: true }], ['bbps_utility_electricity']);

        const { result } = renderHook(() =>
            usePostpaidEligibility({
                accessKey: 'bbps_utility_electricity',
                amount: 100,
                target: TARGET,
            })
        );

        await waitFor(() => expect(result.current.enabled).toBe(false));
        expect(result.current.visible).toBe(false);
        expect(getPostpaidEligibility).not.toHaveBeenCalled();
    });

    it('shows the option as unavailable, without asking the service, when the purchase has no Postpaid route', async () => {
        givenServices([{ label: 'Postpaid', hasAccess: true }]);

        const { result } = renderHook(() =>
            usePostpaidEligibility({ accessKey: 'ecommerce', amount: 100, target: null })
        );

        await waitFor(() => expect(result.current.enabled).toBe(true));
        expect(result.current.state).toBe('unsupported');
        expect(result.current.visible).toBe(true);
        expect(getPostpaidEligibility).not.toHaveBeenCalled();
    });

    it('hides the option when the service answers notOnPlan', async () => {
        givenServices([{ label: 'Postpaid', hasAccess: true }]);
        (getPostpaidEligibility as Mock).mockResolvedValue({ eligibility: { state: 'notOnPlan' } });

        const { result } = renderHook(() =>
            usePostpaidEligibility({
                accessKey: 'bbps_utility_electricity',
                amount: 10,
                target: TARGET,
            })
        );

        await waitFor(() => expect(result.current.state).toBe('notOnPlan'));
        expect(result.current.visible).toBe(false);
    });

    it('fetches the eligibility for the service and amount', async () => {
        givenServices([{ label: 'Postpaid', hasAccess: true }]);
        (getPostpaidEligibility as Mock).mockResolvedValue({
            eligibility: { state: 'available', available: '100.00', creditLimit: '500.00' },
        });

        const { result } = renderHook(() =>
            usePostpaidEligibility({
                accessKey: 'bbps_utility_electricity',
                amount: 42.5,
                target: TARGET,
            })
        );

        await waitFor(() => expect(result.current.state).toBe('available'));
        expect(getPostpaidEligibility).toHaveBeenCalledWith(
            { userType: 'corporate', userId: 7 },
            { service: 'bbps_utility_electricity', amount: 42.5 }
        );
        expect(result.current.eligibility?.available).toBe('100.00');
    });

    it('reports a load error and recovers on retry', async () => {
        givenServices([{ label: 'Postpaid', hasAccess: true }]);
        (getPostpaidEligibility as Mock).mockResolvedValueOnce(false).mockResolvedValueOnce({
            eligibility: { state: 'notApplied' },
        });

        const { result } = renderHook(() =>
            usePostpaidEligibility({
                accessKey: 'bbps_utility_electricity',
                amount: 1,
                target: TARGET,
            })
        );

        await waitFor(() => expect(result.current.state).toBe('loadError'));
        await act(async () => {
            await result.current.refetch();
        });
        expect(result.current.state).toBe('notApplied');
    });

    it('turns an available limit into a failed attempt until cleared, and refetches on a refusal', async () => {
        givenServices([{ label: 'Postpaid', hasAccess: true }]);
        (getPostpaidEligibility as Mock).mockResolvedValue({ eligibility: { state: 'available' } });

        const { result } = renderHook(() =>
            usePostpaidEligibility({
                accessKey: 'bbps_utility_electricity',
                amount: 1,
                target: TARGET,
            })
        );
        await waitFor(() => expect(result.current.state).toBe('available'));

        act(() => result.current.markFailed(undefined));
        expect(result.current.state).toBe('paymentFailed');
        expect(getPostpaidEligibility).toHaveBeenCalledTimes(1);

        act(() => result.current.clearFailed());
        expect(result.current.state).toBe('available');

        (getPostpaidEligibility as Mock).mockResolvedValue({
            eligibility: { state: 'notEnoughCredit' },
        });
        await act(async () => {
            result.current.markFailed('INSUFFICIENT_CREDIT');
        });
        await waitFor(() => expect(result.current.state).toBe('notEnoughCredit'));
        expect(getPostpaidEligibility).toHaveBeenCalledTimes(2);
    });
});
