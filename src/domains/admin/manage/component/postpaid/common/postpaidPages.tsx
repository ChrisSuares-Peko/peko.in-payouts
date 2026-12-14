import { ReactNode } from 'react';

import {
    AppstoreOutlined,
    BankOutlined,
    ExperimentOutlined,
    FileTextOutlined,
    FormOutlined,
    SafetyCertificateOutlined,
    SettingOutlined,
    WalletOutlined,
} from '@ant-design/icons';

import { paths } from '@routes/paths';

import { PostpaidNavCounts } from '../../../types/postpaid/overview';

export type PostpaidPageGroup = 'operations' | 'setup';

export type PostpaidPage = {
    label: string;
    slug: string;
    icon: ReactNode;
    group: PostpaidPageGroup;
    subService?: string;
    countKey?: keyof PostpaidNavCounts;
};

export const POSTPAID_PAGES: PostpaidPage[] = [
    {
        label: 'Overview',
        slug: paths.postpaidAdmin.overview,
        icon: <AppstoreOutlined />,
        group: 'operations',
    },
    {
        label: 'Applications',
        slug: paths.postpaidAdmin.applications,
        icon: <FileTextOutlined />,
        group: 'operations',
        subService: 'Applications',
        countKey: 'applications',
    },
    {
        label: 'Approvals',
        slug: paths.postpaidAdmin.approvals,
        icon: <SafetyCertificateOutlined />,
        group: 'operations',
        subService: 'Approvals',
        countKey: 'approvals',
    },
    {
        label: 'Payments',
        slug: paths.postpaidAdmin.payments,
        icon: <BankOutlined />,
        group: 'operations',
        subService: 'Payments',
        countKey: 'payments',
    },
    {
        label: 'Accounts',
        slug: paths.postpaidAdmin.accounts,
        icon: <WalletOutlined />,
        group: 'operations',
        subService: 'Accounts',
    },
    {
        label: 'Rule engines',
        slug: paths.postpaidAdmin.ruleEngines,
        icon: <ExperimentOutlined />,
        group: 'setup',
        subService: 'Rule Engines',
    },
    {
        label: 'Forms',
        slug: paths.postpaidAdmin.forms,
        icon: <FormOutlined />,
        group: 'setup',
        subService: 'Forms',
    },
    {
        label: 'Settings',
        slug: paths.postpaidAdmin.settings,
        icon: <SettingOutlined />,
        group: 'setup',
        subService: 'Settings',
    },
];
