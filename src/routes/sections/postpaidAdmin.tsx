import { Suspense, lazy } from 'react';

import { Navigate, Outlet } from 'react-router-dom';

import PostpaidLayout from '@layouts/PostpaidLayout';
import { paths } from '@routes/paths';
import AuthGuard from '@src/guard/AuthGuard';
import RoleGuard from '@src/guard/RoleGuard';
import SystemUserGuard from '@src/guard/SystemUserGuard';

const PostpaidOverview = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/overview/PostpaidOverview')
);
const PostpaidApplications = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/applications/PostpaidApplications')
);
const PostpaidApplicationDetail = lazy(
    () =>
        import('@src/domains/admin/manage/component/postpaid/applications/PostpaidApplicationDetail')
);
const PostpaidApprovals = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/approvals/PostpaidApprovals')
);
const PostpaidPayments = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/payments/PostpaidPayments')
);
const PostpaidAccounts = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/accounts/PostpaidAccounts')
);
const PostpaidAccountDetail = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/accounts/PostpaidAccountDetail')
);
const PostpaidRuleEngines = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/ruleEngines/PostpaidRuleEngines')
);
const PostpaidRuleEngineDetail = lazy(
    () =>
        import('@src/domains/admin/manage/component/postpaid/ruleEngines/PostpaidRuleEngineDetail')
);
const PostpaidForms = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/forms/PostpaidForms')
);
const PostpaidFormDetail = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/forms/PostpaidFormDetail')
);
const PostpaidSettings = lazy(
    () => import('@src/domains/admin/manage/component/postpaid/settings/PostpaidSettings')
);

export const postpaidAdminRoutes = [
    {
        path: '',
        element: (
            <AuthGuard>
                <SystemUserGuard>
                    <PostpaidLayout>
                        <RoleGuard>
                            <Suspense>
                                <Outlet />
                            </Suspense>
                        </RoleGuard>
                    </PostpaidLayout>
                </SystemUserGuard>
            </AuthGuard>
        ),
        children: [
            {
                path: paths.systemUser.postpaid,
                children: [
                    {
                        index: true,
                        element: <Navigate to={paths.postpaidAdmin.overview} replace />,
                    },
                    { element: <PostpaidOverview />, path: paths.postpaidAdmin.overview },
                    { element: <PostpaidApplications />, path: paths.postpaidAdmin.applications },
                    {
                        element: <PostpaidApplicationDetail />,
                        path: paths.postpaidAdmin.applicationDetail,
                    },
                    { element: <PostpaidApprovals />, path: paths.postpaidAdmin.approvals },
                    { element: <PostpaidPayments />, path: paths.postpaidAdmin.payments },
                    { element: <PostpaidAccounts />, path: paths.postpaidAdmin.accounts },
                    { element: <PostpaidAccountDetail />, path: paths.postpaidAdmin.accountDetail },
                    { element: <PostpaidRuleEngines />, path: paths.postpaidAdmin.ruleEngines },
                    {
                        element: <PostpaidRuleEngineDetail />,
                        path: paths.postpaidAdmin.ruleEngineDetail,
                    },
                    { element: <PostpaidForms />, path: paths.postpaidAdmin.forms },
                    { element: <PostpaidFormDetail />, path: paths.postpaidAdmin.formDetail },
                    { element: <PostpaidSettings />, path: paths.postpaidAdmin.settings },
                ],
            },
        ],
    },
];
