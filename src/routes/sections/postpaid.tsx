import { lazy } from 'react';

import { paths } from '../paths';

const PostpaidEntry = lazy(() => import('@src/domains/dashboard/postpaid/pages/PostpaidEntry'));
const ApplyLanding = lazy(() => import('@src/domains/dashboard/postpaid/pages/ApplyLanding'));
const ApplyStep = lazy(() => import('@src/domains/dashboard/postpaid/pages/ApplyStep'));
const ApplicationStatus = lazy(
    () => import('@src/domains/dashboard/postpaid/pages/ApplicationStatus')
);
const ActivateOffer = lazy(() => import('@src/domains/dashboard/postpaid/pages/ActivateOffer'));
const PostpaidDashboard = lazy(
    () => import('@src/domains/dashboard/postpaid/pages/PostpaidDashboard')
);
const BillsPage = lazy(() => import('@src/domains/dashboard/postpaid/pages/BillsPage'));
const TransactionsPage = lazy(
    () => import('@src/domains/dashboard/postpaid/pages/TransactionsPage')
);
const BillPage = lazy(() => import('@src/domains/dashboard/postpaid/pages/BillPage'));
const StatementPage = lazy(() => import('@src/domains/dashboard/postpaid/pages/StatementPage'));

export const postpaidRoutes = [
    { element: <PostpaidEntry />, index: true },
    { element: <PostpaidDashboard />, path: paths.postpaid.dashboard },
    { element: <BillsPage />, path: paths.postpaid.bills },
    { element: <TransactionsPage />, path: paths.postpaid.transactions },
    { element: <BillPage />, path: paths.postpaid.bill },
    { element: <StatementPage />, path: paths.postpaid.statement },
    { element: <ApplyLanding />, path: paths.postpaid.apply },
    { element: <ApplyStep step="business" />, path: paths.postpaid.applyBusiness },
    { element: <ApplyStep step="documents" />, path: paths.postpaid.applyDocuments },
    { element: <ApplyStep step="signatory" />, path: paths.postpaid.applySignatory },
    { element: <ApplyStep step="review" />, path: paths.postpaid.applyReview },
    { element: <ApplicationStatus />, path: paths.postpaid.application },
    { element: <ActivateOffer />, path: paths.postpaid.activate },
];

export default postpaidRoutes;
