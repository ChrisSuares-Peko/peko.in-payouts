import { useRef } from 'react';

import { DownloadOutlined } from '@ant-design/icons';
import { Button, QRCode, Skeleton, Typography } from 'antd';

import SectionCard from '@domains/dashboard/corporateCards/components/common/SectionCard';
import palette from '@src/whitelabel/palette';

import SupportCard from './SupportCard';
import { getCompanyProfile, getWalletOverview } from '../../api/ctrlPayApi';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { VPA_PENDING_LABEL } from '../../utils/constants';
import { formatDate, formatInr } from '../../utils/format';
import CtrlPayPill from '../common/CtrlPayPill';
import DetailRow from '../common/DetailRow';
import LoadFailed from '../common/LoadFailed';
import TabHeader from '../common/TabHeader';
import BankAccountsPanel from '../funds/BankAccountsPanel';

const { Text } = Typography;

const SettingsTab = () => {
    const {
        data: company,
        isLoading: companyLoading,
        retry: retryCompany,
    } = useCtrlPayResource(getCompanyProfile);
    const {
        data: overview,
        isLoading: overviewLoading,
        retry: retryOverview,
    } = useCtrlPayResource(getWalletOverview);
    const qrContainer = useRef<HTMLDivElement>(null);

    const upiUri =
        overview?.vpa && company
            ? `upi://pay?pa=${encodeURIComponent(overview.vpa)}&pn=${encodeURIComponent(
                  company.businessName
              )}&cu=INR`
            : '';

    const downloadQr = () => {
        const canvas = qrContainer.current?.querySelector('canvas');
        if (!canvas) return;
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'ctrlpay-wallet-qr.png';
        link.click();
    };

    const walletPending = overviewLoading || companyLoading;

    return (
        <div className="flex flex-col gap-6">
            <TabHeader
                title="Settings"
                description="Your verified business, the wallet identity, and support."
            />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <SectionCard
                    title="Company"
                    subtitle="Verified details. These cannot be changed from here."
                    action={<CtrlPayPill label="Verified" tone="success" />}
                >
                    {companyLoading && <Skeleton active paragraph={{ rows: 5 }} />}
                    {!companyLoading && !company && (
                        <LoadFailed
                            message="We could not load your company details."
                            onRetry={retryCompany}
                        />
                    )}
                    {!companyLoading && company && (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                                <DetailRow label="Business name" value={company.businessName} />
                                <DetailRow label="Business PAN" value={company.pan} />
                                <DetailRow label="Entity type" value={company.entityType} />
                                <DetailRow
                                    label="Admin"
                                    value={`${company.adminName} (${company.adminRole})`}
                                />
                                <DetailRow label="Email" value={company.email} />
                                <DetailRow label="Mobile" value={company.mobile} />
                            </div>
                            {overview?.liveSince && (
                                <Text className="text-xs text-textGreyLight">
                                    Wallet live since {formatDate(overview.liveSince)}
                                </Text>
                            )}
                        </div>
                    )}
                </SectionCard>

                <SectionCard
                    title="Wallet"
                    subtitle="Pay this ID or scan the QR from any UPI app to load the wallet."
                >
                    {walletPending && <Skeleton active avatar paragraph={{ rows: 4 }} />}
                    {!walletPending && !overview && (
                        <LoadFailed
                            message="We could not load your wallet details."
                            onRetry={retryOverview}
                        />
                    )}
                    {!walletPending && overview && (
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                            {upiUri && (
                                <div
                                    ref={qrContainer}
                                    className="self-start rounded-xl border border-borderCard p-2"
                                >
                                    <QRCode
                                        value={upiUri}
                                        size={148}
                                        bordered={false}
                                        bgColor={palette.white}
                                        type="canvas"
                                    />
                                </div>
                            )}
                            <div className="flex min-w-0 flex-col gap-3">
                                <DetailRow
                                    label="Wallet UPI ID"
                                    value={overview.vpa ?? VPA_PENDING_LABEL}
                                    copyable={Boolean(overview.vpa)}
                                />
                                <DetailRow label="Balance" value={formatInr(overview.balance)} />
                                <DetailRow
                                    label="Live since"
                                    value={
                                        overview.liveSince ? formatDate(overview.liveSince) : '—'
                                    }
                                />
                                <div className={upiUri ? '' : 'hidden'}>
                                    <Button
                                        icon={<DownloadOutlined />}
                                        onClick={downloadQr}
                                        className="font-medium"
                                    >
                                        Download QR
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </SectionCard>

                <BankAccountsPanel variant="settings" />
                <SupportCard />
            </div>
        </div>
    );
};

export default SettingsTab;
