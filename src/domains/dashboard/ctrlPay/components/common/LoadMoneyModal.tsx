import { Alert, Button, Modal, Skeleton, Typography } from 'antd';

import {
    MODAL_CLOSE_ICON,
    ROUNDED_MODAL_CLASSNAMES,
} from '@domains/dashboard/corporateCards/components/common/modalProps';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import AppStoreBadges from './AppStoreBadges';
import DetailRow from './DetailRow';
import IssuedByMswipe from './IssuedByMswipe';
import { getVirtualAccount } from '../../api/ctrlPayApi';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { VPA_PENDING_LABEL } from '../../utils/constants';

const { Title, Text } = Typography;

interface LoadMoneyModalProps {
    open: boolean;
    onClose: () => void;
    vpa: string | null;
}

type LoadMoneyContentProps = Omit<LoadMoneyModalProps, 'open'>;

const LoadMoneyContent = ({ onClose, vpa }: LoadMoneyContentProps) => {
    const dispatch = useAppDispatch();
    const { data: account, isLoading } = useCtrlPayResource(getVirtualAccount);

    const copyAllDetails = async () => {
        if (!account) return;
        const details = [
            `Account name: ${account.accountName}`,
            `Account number: ${account.accountNumber}`,
            `IFSC: ${account.ifsc}`,
            `Wallet UPI ID: ${vpa ?? VPA_PENDING_LABEL}`,
        ].join('\n');
        try {
            await navigator.clipboard.writeText(details);
            dispatch(
                showToast({ variant: 'success', description: 'Details copied successfully.' })
            );
        } catch {
            dispatch(
                showToast({
                    variant: 'error',
                    description: 'Could not copy the details. Please copy them one by one.',
                })
            );
        }
    };

    const renderAccount = () => {
        if (isLoading) return <Skeleton active title={false} paragraph={{ rows: 3 }} />;
        if (!account) {
            return (
                <Text className="text-sm text-textBody">
                    The virtual account details are not available right now. Please try again in a
                    little while.
                </Text>
            );
        }
        return (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <DetailRow label="Account name" value={account.accountName} copyable />
                </div>
                <DetailRow label="Account number" value={account.accountNumber} copyable />
                <DetailRow label="IFSC" value={account.ifsc} copyable />
            </div>
        );
    };

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <Title level={4} className="!mb-0 !text-textHeadings">
                    Load money into the wallet
                </Title>
                <Text className="text-sm text-textBody">
                    Transfer from a whitelisted company bank account by NEFT, RTGS or IMPS to the
                    virtual account below. Funds reflect in the wallet automatically, subject to the
                    wallet&apos;s balance and limit rules.
                </Text>
            </div>

            <div className="rounded-xl border border-borderCard bg-surfaceGray p-4">
                {renderAccount()}
            </div>

            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                    <Text className="text-sm font-semibold text-textHeadings">Or load by UPI</Text>
                    <Text className="text-sm text-textBody">
                        Pay the wallet&apos;s own UPI ID from any UPI app linked to a whitelisted
                        account, or scan the wallet QR in the CTRLPay app.
                    </Text>
                </div>
                <DetailRow
                    label="Wallet UPI ID"
                    value={vpa ?? VPA_PENDING_LABEL}
                    copyable={Boolean(vpa)}
                />
                <AppStoreBadges />
            </div>

            <Alert
                type="info"
                showIcon
                message="Only transfers from whitelisted accounts are accepted; cash loading is not allowed on a PPI wallet. NEFT and IMPS settle within minutes, RTGS instantly during banking hours."
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button onClick={onClose} className="font-medium">
                    Close
                </Button>
                <Button
                    type="primary"
                    disabled={!account}
                    onClick={copyAllDetails}
                    className="font-medium"
                >
                    Copy all details
                </Button>
            </div>

            <IssuedByMswipe />
        </div>
    );
};

const LoadMoneyModal = ({ open, ...contentProps }: LoadMoneyModalProps) => (
    <Modal
        open={open}
        onCancel={contentProps.onClose}
        footer={null}
        centered
        width={560}
        destroyOnHidden
        classNames={ROUNDED_MODAL_CLASSNAMES}
        closeIcon={MODAL_CLOSE_ICON}
    >
        {open && <LoadMoneyContent {...contentProps} />}
    </Modal>
);

export default LoadMoneyModal;
