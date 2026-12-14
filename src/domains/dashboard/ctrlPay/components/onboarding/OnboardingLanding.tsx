import { ReactNode } from 'react';

import {
    BankOutlined,
    ControlOutlined,
    DashboardOutlined,
    MobileOutlined,
    ProfileOutlined,
    QrcodeOutlined,
} from '@ant-design/icons';
import { Alert, Button, Typography } from 'antd';

import AppStoreBadges from '../common/AppStoreBadges';

const { Title, Text } = Typography;

const FEATURES: { icon: ReactNode; title: string; description: string }[] = [
    {
        icon: <QrcodeOutlined />,
        title: 'Pay anywhere on UPI',
        description:
            'Scan any UPI QR - fuel pumps, couriers, cafés, airlines - and pay straight from the company wallet in the CTRLPay app.',
    },
    {
        icon: <ControlOutlined />,
        title: 'You decide who funds it',
        description:
            'Whitelist up to 5 company bank accounts. Transfers from any other account are rejected.',
    },
    {
        icon: <DashboardOutlined />,
        title: 'Balance and limits at a glance',
        description:
            "See the balance, this month's spends and loads, and what is left of today's limits.",
    },
    {
        icon: <ProfileOutlined />,
        title: 'Books-ready records',
        description:
            'Every spend and load with its UPI reference, statements for any period, and CSV or PDF downloads.',
    },
    {
        icon: <BankOutlined />,
        title: 'Prepaid, ring-fenced funds',
        description:
            'Load by NEFT, IMPS or UPI. Balances sit in a safeguarded escrow account and never touch your bank account.',
    },
    {
        icon: <MobileOutlined />,
        title: 'Verified from here',
        description:
            'Verify the business PAN, upload the KYC documents and follow the review from Peko. Bind the wallet in the CTRLPay app to go live.',
    },
];

interface OnboardingLandingProps {
    isSaving: boolean;
    reconnectRequired: boolean;
    onGetStarted: () => void;
}

const OnboardingLanding = ({
    isSaving,
    reconnectRequired,
    onGetStarted,
}: OnboardingLandingProps) => (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 sm:gap-7">
        {reconnectRequired && (
            <Alert
                type="warning"
                showIcon
                message="Your CTRLPay sign-in has ended. Sign in again to pick up where you left off."
            />
        )}
        <div className="flex flex-col items-center gap-3 text-center sm:gap-4">
            <Text className="rounded-full bg-bgLightPink px-3 py-1 text-xs text-textLightRed sm:px-4 sm:py-1.5 sm:text-sm">
                CTRLPay
            </Text>
            <Title level={2} className="!mb-0 !text-2xl !text-textHeadings sm:!text-3xl">
                One company wallet. Every UPI QR. Full control.
            </Title>
            <Text className="text-sm text-textBody sm:px-8 sm:text-base xl:px-24">
                Load money from your company bank account and pay at any UPI QR from the prepaid
                balance. Every rupee is tracked and ready for the books - with the wallet issued by
                Mswipe, an RBI-licensed prepaid payment instrument.
            </Text>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 xl:gap-6">
            {FEATURES.map(({ icon, title, description }) => (
                <div
                    key={title}
                    className="flex flex-col gap-3 rounded-2xl bg-bgSkin p-5 sm:rounded-3xl sm:p-6"
                >
                    <span className="flex size-10 items-center justify-center rounded-full bg-white text-lg text-textLightRed">
                        {icon}
                    </span>
                    <Text className="text-sm font-medium text-textHeadings sm:text-base">
                        {title}
                    </Text>
                    <Text className="text-xs text-textBody sm:text-sm">{description}</Text>
                </div>
            ))}
        </div>
        <div className="flex flex-col items-center gap-3 sm:gap-4">
            <Text className="text-center text-sm font-medium text-textHeadings sm:text-base">
                Get started with a quick business verification - most companies are live within a
                day.
            </Text>
            <Button
                type="primary"
                loading={isSaving}
                onClick={onGetStarted}
                className="!h-12 w-full font-medium sm:!h-14 sm:!w-52 sm:text-base"
            >
                {reconnectRequired ? 'Sign in to CTRLPay' : 'Get Started'}
            </Button>
            <Text className="text-center text-xs text-textGreyLight">
                You will sign in to CTRLPay with the email of the business&apos;s authorised person.
            </Text>
        </div>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-borderCard bg-white p-5 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="flex flex-col gap-1">
                <Text className="text-sm font-medium text-textHeadings">Pay from the app</Text>
                <Text className="text-xs text-textBody">
                    Download the CTRLPay app to scan and pay, set the wallet PIN and bind your
                    phone. Manage the wallet&apos;s funds and statements from here.
                </Text>
            </div>
            <div className="shrink-0">
                <AppStoreBadges />
            </div>
        </div>
    </div>
);

export default OnboardingLanding;
