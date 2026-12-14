import { Navigate, useLocation, useRoutes } from 'react-router-dom';

import ENachMandatePublicSuccess from '@src/domains/dashboard/paymentLinks/pages/ENachMandatePublicSuccess';
import PaymentLinkPublicSuccess from '@src/domains/dashboard/paymentLinks/pages/PaymentLinkPublicSuccess';
import OnlineProposalPage from '@src/domains/dashboard/Procure/components/Proposals/OnlineProposalPage';
import OnlinePOAcknowledgePage from '@src/domains/dashboard/Procure/components/PurchaseOrderDetails/OnlinePOAcknowledgePage';
import OndcStaticTermsPage from '@src/domains/pages/OndcStaticTermsPage';
import PageNotFound from '@src/domains/pages/PageNotFound';
import { paths } from '@src/routes/paths';

import { accountingAdminRoutes } from './accountingAdmin';
import { authRoutes } from './auth';
import { dashboardRoutes } from './dashboard';
import { employeeRoutes } from './employee';
import { postpaidAdminRoutes } from './postpaidAdmin';
// import { planRoutes } from './plans';
import { systemUserRoutes } from './systemUser';

// PROTOTYPE-SETUP: SIDEBAR_MODE "only-this-module" — the demo exposes Payouts only. Every route
// outside /payouts (other services, login, admin portals, 404) redirects there. The other modules'
// routes stay registered; they are just unreachable. Router ranks routes by specificity, so a plain
// '*' route could not catch them; this check runs ahead of the route match instead.
const PROTOTYPE_SCOPE = paths.dashboard.payout;
const isInPrototypeScope = (pathname: string) =>
    pathname === PROTOTYPE_SCOPE || pathname.startsWith(`${PROTOTYPE_SCOPE}/`);

export default function Router() {
    const { pathname } = useLocation();
    const routes = useRoutes([
        {
            // PROTOTYPE-SETUP: '/' lands on Payouts (was the role's root path / login).
            path: '/',
            element: <Navigate to={PROTOTYPE_SCOPE} replace />,
        },

        // Public routes — must be before dashboardRoutes so they are not caught by the AuthGuard layout
        { path: paths.paymentLinkPublicSuccess, element: <PaymentLinkPublicSuccess /> },
        { path: paths.eNachMandatePublicSuccess, element: <ENachMandatePublicSuccess /> },
        { path: paths.rfqPublicSubmit, element: <OnlineProposalPage /> },
        { path: paths.poPublicAcknowledge, element: <OnlinePOAcknowledgePage /> },

        // Auth routes
        ...authRoutes,

        // Dashboard routes
        ...dashboardRoutes,

        // Subscription routes
        // ...planRoutes,

        // Accounting portal (system user)
        ...accountingAdminRoutes,

        // Postpaid portal (system user)
        ...postpaidAdminRoutes,

        // System User routes
        ...systemUserRoutes,

        // Employee (ESS) routes
        ...employeeRoutes,

        // Public ONDC Buyer NP static terms (no auth required)
        { path: paths.ondcStaticTerms, element: <OndcStaticTermsPage /> },

        // No match 404
        { path: '/404', element: <PageNotFound /> },
        { path: '*', element: <Navigate to="/404" replace /> },
    ]);

    if (!isInPrototypeScope(pathname)) {
        return <Navigate to={PROTOTYPE_SCOPE} replace />;
    }
    return routes;
}
