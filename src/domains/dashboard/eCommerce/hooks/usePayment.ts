import { useCallback, useState } from 'react';

import { capitalize } from 'lodash';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';
import { accessKeys } from '@utils/accessKeys';

import { setPaymentData } from '../../payments/slices/payment';
import { POSTPAID_PAYMENT_URL } from '../../paymentsV2/utils/postpaidCheckout';
import { getSubscriptionPricing } from '../../plans/api';
import { buildPricingSummary } from '../../plans/utils';
import { PlanType } from '../types';

export default function usePayment() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const path =
        window.location.href.toLocaleLowerCase()?.split('/plan-details')[0] || window.location.href;
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmission = useCallback(
        async (plan: string, duration: PlanType, planId: number) => {
            try {
                setIsLoading(true);

                const pricing = await getSubscriptionPricing({
                    userId: id,
                    userType: role,
                    packageId: planId,
                    billingType: duration === PlanType.Annually ? 'ANNUALLY' : 'MONTHLY',
                });
                if (!pricing) {
                    dispatch(
                        showToast({
                            variant: 'error',
                            description: 'Unable to fetch the plan price. Please try again.',
                        })
                    );
                    return;
                }

                const { packagePrice, packageDiscount, additionalDiscount, expectedPaymentAmount } =
                    pricing;
                const total = Number(expectedPaymentAmount) || 0;

                const billSummary = [
                    { key: 'Service name', value: 'Peko Commerce' },
                    { key: 'Plan name', value: plan },
                    { key: 'Billing cycle', value: capitalize(duration) },
                ];

                const paymentSummary = buildPricingSummary(pricing);

                const requestBody = {
                    amount: `${total}`,
                    pgAmount: `${total}`,
                    subscriptionPlan: plan,
                    isSubscription: true,
                    subscriptionDuration: duration,
                    packageId: planId,
                    accessKey: accessKeys.ecommerceStore,
                    currentUrl: path,
                    successUrl: paths.dashboard.ecommerce,
                    isEcommerceSubscription: true,
                    isUpgrade: additionalDiscount > 0,
                    upgradeCredit: additionalDiscount,
                    planPrice: packagePrice,
                    discount: packageDiscount,
                };

                dispatch(
                    setPaymentData({
                        billSummary,
                        paymentSummary,
                        totalAmount: total,
                        title: 'Bill Summary',
                        payload: requestBody,
                        url: '',
                        postpaidUrl: POSTPAID_PAYMENT_URL,
                        successPath: `${paths.dashboard.ecommerce}/${paths.ecommerce.paymentsuccess}`,
                    })
                );

                // Read by the generic checkout event in payments/hooks/usePaymentApi.ts, which
                // fires peko_commerce_checkout on Pay and seeds paymentResult for the plans
                // success/failure pages. moengage_prefix overrides the raw 'Peko Commerce' name.
                sessionStorage.setItem(
                    'service_details',
                    JSON.stringify({
                        serviceDetails: {
                            moengage_prefix: 'peko_commerce',
                            checkout_viewed: true,
                            plan_name: plan,
                            plan_price: Number(packagePrice) || 0,
                            billing_cycle: capitalize(duration),
                        },
                    })
                );

                navigate(paths.dashboard.payments);
            } catch (error) {
                console.error('Error in handleSubmission:', error);
            } finally {
                setIsLoading(false);
            }
        },
        [id, role, path, dispatch, navigate]
    );

    return { handleSubmission, isLoading };
}
