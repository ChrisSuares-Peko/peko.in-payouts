import { lazy } from 'react';

import { Navigate } from 'react-router-dom';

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

export const payoutRoutes = [
    { element: <Navigate to="onboarding" replace />, index: true },
    { element: <PayoutActivation />, path: 'onboarding' },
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