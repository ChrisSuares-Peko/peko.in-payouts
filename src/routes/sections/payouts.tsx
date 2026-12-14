import { lazy } from 'react';

import { Navigate } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';

const PayoutActivation = lazy(() => import('@src/domains/dashboard/Payouts/Pages/PayoutActivation'));
const PaymentDashboard = lazy(() => import('@src/domains/dashboard/Payouts/Pages/PayoutDashboard'));
const BillPayoutPage = lazy(() => import('@src/domains/dashboard/Payouts/Pages/BillPayoutPage'));
const AllPayoutsPage = lazy(() => import('@src/domains/dashboard/Payouts/Pages/AllPayoutsPage'));
// PROTOTYPE-SETUP: these existing pages are not routed in the product (Rejected is rendered inside
// PayoutActivation, UnderReview only by Payment Links, PayoutOnboarding nowhere). Prototype-only
// routes let the Prototype nav open them directly. Components are used unchanged.
const PayoutOnboarding = lazy(() => import('@src/domains/dashboard/Payouts/Pages/PayoutOnboarding'));
const PayoutUnderReview = lazy(() => import('@src/domains/dashboard/Payouts/Pages/PayoutUnderReview'));
const PayoutRejected = lazy(() => import('@src/domains/dashboard/Payouts/Pages/PayoutRejected'));

const PROTOTYPE_REJECTION_REASON =
    'The cancelled cheque uploaded is unclear and the account holder name could not be verified.';

// PROTOTYPE-SETUP: remount PayoutActivation when the Prototype nav's NuPay status changes, so its own
// status -> screen logic runs fresh (its effect ignores a status going back to "no record").
const PrototypeKeyedPayoutActivation = () => {
    const status = useAppSelector(state => state.reducer.prototypeNupayStatus.status);
    return <PayoutActivation key={status} />;
};

export const payoutRoutes = [
    { element: <Navigate to="onboarding" replace />, index: true },
    { element: <PrototypeKeyedPayoutActivation />, path: 'onboarding' },
    { element: <PaymentDashboard />, path: 'dashboard' },
    { element: <BillPayoutPage />, path: 'bill-payout' },
    { element: <AllPayoutsPage />, path: 'all-payouts' },
    // PROTOTYPE-SETUP: prototype-only routes, see above.
    { element: <PayoutOnboarding refresh={() => {}} />, path: 'proto/onboarding' },
    { element: <PayoutUnderReview />, path: 'proto/under-review' },
    {
        element: <PayoutRejected rejectionReason={PROTOTYPE_REJECTION_REASON} />,
        path: 'proto/rejected',
    },
];