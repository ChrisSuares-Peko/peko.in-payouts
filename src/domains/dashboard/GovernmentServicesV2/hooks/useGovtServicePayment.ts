import { useCallback, useEffect, useState } from 'react';

import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';

import { setPaymentData } from '@domains/dashboard/payments/slices/payment';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { store } from '@src/store/store';
import { accessKeys } from '@utils/accessKeys';

import useSurchargeApi from './useSurchargeApi';
import { VendorServiceDetail, getVendorServiceDetailsApi } from '../apis';
import { createVendorCheckoutApi } from '../apis/vendorCheckout';
import { Service } from '../types';
import { resolveGovtServiceFormSegment } from '../utils';
import { filterDscVariants } from '../utils/dscForm';
import {
    TrademarkProtectionSubscriptionFields,
    computeSubscriptionDateRange,
    derivePlanYears,
    isTrademarkProtectionService,
} from '../utils/trademarkProtectionForm';
import { savePendingCheckout } from '../utils/vendorCheckout';

interface Params {
    selectedService: Service | null;
}

// Doc §19 — sent as extra_field.subscription on Create Order; this call itself is the
// subscription's activation, so there's no separate post-payment registration step for it.
interface SubscriptionPaymentParams {
    bid: string;
    fields: TrademarkProtectionSubscriptionFields;
}

// Mirrors giftCards' usePayment — surcharge is only fetched from proceedToPayment on submit, never reactively while viewing the page.
export default function useGovtServicePayment({ selectedService }: Params) {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const { getGovtServiceSurcharge, isLoading: isSurchargeLoading } = useSurchargeApi();

    const [variants, setVariants] = useState<VendorServiceDetail[]>([]);
    const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
    const [isVariantsLoading, setIsVariantsLoading] = useState(true);

    const selectedVariant = variants.find(v => v.id === selectedVariantId) ?? null;

    // Fetch the vendor's variants for this service_id once; falls back to cached catalog pricing if
    // there's no service_id. Trademark Protection ALSO needs this — its plan length (1yr/3yr) is
    // one of these variants, and the picked variant's id is sent as subscription_variant_id on
    // Create Order (doc §19).
    useEffect(() => {
        if (!selectedService?.serviceId) {
            setVariants([]);
            setSelectedVariantId(null);
            setIsVariantsLoading(false);
            return;
        }
        setIsVariantsLoading(true);
        getVendorServiceDetailsApi(userId, role, selectedService.serviceId).then(allRows => {
            const rows = filterDscVariants(selectedService.name, allRows);
            setVariants(rows);
            setSelectedVariantId(rows[0]?.id ?? null);
            setIsVariantsLoading(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedService?.serviceId]);

    // Payment Breakdown preview: price + government fee only (surcharge is only known once Continue is clicked).
    // Number(...)-coerced — vendor fields sometimes arrive as numeric strings, and plain `+` would string-concat instead of add.
    const cachedFee =
        selectedService && selectedService.govtFee !== 'Free' ? Number(selectedService.govtFee) : 0;
    const govFee = selectedVariant ? Number(selectedVariant.government_fee_amount) || 0 : cachedFee;
    const pekoFee = selectedVariant
        ? Number(selectedVariant.price) || 0
        : Number(selectedService?.price) || 0;
    const totalAmount = govFee + pekoFee;

    // Continue's payment step: fetches the real surcharge, dispatches setPaymentData, then navigates to the shared payment page.
    // No applicationId sent — paymentGateway resolves the application row server-side by {credentialId, serviceId}.
    const proceedToPayment = useCallback(async (subscription?: SubscriptionPaymentParams) => {
        if (!selectedService) return;

        // Read straight from the store, not useSelector — handleContinue dispatches setVendorGid then calls this synchronously,
        // before a re-render would pick up the new value via useSelector.
        const { vendorGid } = store.getState().reducer.governmentServices;

        const { surcharge: surchargeAmount, corporateCashback: cashback } =
            await getGovtServiceSurcharge(totalAmount);
        const total = totalAmount + surchargeAmount - cashback;
        // catalog_id for Create Order — the selected variant's id, falling back to the static accessKey.
        // Kept as its own vendorCatalogId field, not payload.accessKey — the shared payment page's surcharge lookups
        // expect payload.accessKey to be the fixed service-operator key, not a per-item variant id.
        const vendorCatalogId = selectedVariant
            ? String(selectedVariant.id)
            : selectedService.accessKey;

        // billSummary must be non-empty — PaymentSummary redirects home when it's empty.
        const billSummary = [
            { key: 'Service', value: selectedVariant?.service_name ?? selectedService.name },
            ...(selectedVariant?.variant_name
                ? [{ key: 'Plan', value: selectedVariant.variant_name }]
                : []),
        ];
        const paymentSummary = [
            { key: 'Price', value: `₹ ${pekoFee.toLocaleString('en-IN')}` },
            ...(govFee > 0
                ? [{ key: 'Government Fee', value: `₹ ${govFee.toLocaleString('en-IN')}` }]
                : []),
            ...(surchargeAmount > 0
                ? [
                      {
                          key: 'Platform fee (inclusive of GST)',
                          value: `₹ ${surchargeAmount.toLocaleString('en-IN')}`,
                      },
                  ]
                : []),
        ];

        const isSubscription = isTrademarkProtectionService(selectedService.serviceId);

        const successPath = isSubscription
            ? `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}/${paths.governmentServices.subscriptions}/${subscription?.bid ?? ''}`
            : `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}/${resolveGovtServiceFormSegment(
                  selectedService.name,
                  selectedService.category,
                  selectedService.serviceId
              )}`;

        // Doc §19, Table 19.3 — extra_field.subscription's exact field names; brand/class are
        // numeric/string per the table but the vendor's own sample (§31) shows brand as free text,
        // so it's sent as-is rather than coerced.
        let subscriptionExtraField: Record<string, unknown> | undefined;
        if (isSubscription && subscription) {
            const planYears = derivePlanYears(selectedVariant?.variant_name);
            // Customer-picked Start Month & Year (matches the vendor's own CustomerCentral UI,
            // which auto-derives Expiry Month & Year from it) — falls back to the current month
            // only if the picker was somehow left empty.
            const startFrom = subscription.fields.subscriptionStartMonth
                ? dayjs(subscription.fields.subscriptionStartMonth).toDate()
                : new Date();
            const { subscriptionStartDate, subscriptionEndDate } = computeSubscriptionDateRange(
                planYears,
                startFrom
            );
            subscriptionExtraField = {
                subscription_bid: subscription.bid,
                subscription_start_date: subscriptionStartDate,
                subscription_end_date: subscriptionEndDate,
                subscription_variant_id: selectedVariant?.id ?? null,
                application_number: subscription.fields.applicationNumber,
                class: subscription.fields.trademarkClass,
                brand: subscription.fields.brand,
            };
        }

        dispatch(
            setPaymentData({
                title: 'Government Service Payment',
                billSummary,
                paymentSummary,
                totalAmount: total,
                payload: {
                    // Vendor's numeric service_id — paymentGateway looks up the application row by {credentialId, serviceId}.
                    serviceId: selectedService.serviceId,
                    accessKey: accessKeys.governmentServices,
                    vendorCatalogId,
                    amount: totalAmount,
                    currentUrl: window.location.href,
                    // customer_id from Create Lead — required by the vendor Create Order call.
                    ...(vendorGid ? { gid: vendorGid } : {}),
                    ...(subscriptionExtraField ? { extra_field: { subscription: subscriptionExtraField } } : {}),
                },
                url: 'purchase/govt-services/applications/payment',
                earningCashbackAmount: cashback,
                successPath,
                navigatePath: `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}`,
            })
        );

        navigate(paths.dashboard.payments);
    }, [
        selectedService,
        selectedVariant,
        govFee,
        pekoFee,
        totalAmount,
        getGovtServiceSurcharge,
        dispatch,
        navigate,
    ]);

    // DSC / Virtual Office: no Peko payment page — the customer pays on IndiaFilings' checkout.
    const startVendorCheckout = useCallback(
        async (applicationRowId: number) => {
            if (!selectedService) return;
            const checkout = await createVendorCheckoutApi(userId, role, {
                applicationRowId,
                vendorCatalogId: selectedVariant ? String(selectedVariant.id) : selectedService.accessKey,
            });
            if (!checkout?.redirectUrl) return;
            const servicePath = `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}`;
            // Same resolver as the Peko-payment successPath — sends DSC to dsc-individual / dsc-company.
            const formSegment = resolveGovtServiceFormSegment(
                selectedService.name,
                selectedService.category,
                selectedService.serviceId
            );
            savePendingCheckout({
                applicationRowId,
                serviceName: selectedService.name,
                servicePath,
                formPath: `${servicePath}/${formSegment}`,
            });
            window.location.assign(checkout.redirectUrl);
        },
        [selectedService, selectedVariant, userId, role]
    );

    return {
        variants,
        selectedVariantId,
        setSelectedVariantId,
        selectedVariant,
        govFee,
        pekoFee,
        totalAmount,
        isPricingLoading: isVariantsLoading,
        proceedToPayment,
        startVendorCheckout,
        isProceeding: isSurchargeLoading,
    };
}
