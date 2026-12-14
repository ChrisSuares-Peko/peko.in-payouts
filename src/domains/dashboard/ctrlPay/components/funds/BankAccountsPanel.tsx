import { useState } from 'react';

import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Row, Skeleton, Tooltip, Typography } from 'antd';

import ConfirmActionModal from '@domains/dashboard/corporateCards/components/common/ConfirmActionModal';
import SectionCard from '@domains/dashboard/corporateCards/components/common/SectionCard';

import AddBankAccountModal from './AddBankAccountModal';
import { addBankAccount, getBankAccounts, removeBankAccount } from '../../api/ctrlPayApi';
import bankIcon from '../../assets/bank.svg';
import { useCtrlPayMutation } from '../../hooks/useCtrlPayMutation';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { BankAccount } from '../../types';
import { MAX_WHITELISTED_ACCOUNTS } from '../../utils/constants';
import { maskAccountNumber } from '../../utils/format';
import EmptyState from '../common/EmptyState';
import LoadFailed from '../common/LoadFailed';

const { Text } = Typography;

const AccountDetail = ({ label, value }: { label: string; value: string }) => (
    <Flex vertical gap={2} className="min-w-0 flex-1">
        <Text className="text-[11px] text-textGreyLight">{label}</Text>
        <Text className="text-xs font-medium text-textHeadings">{value}</Text>
    </Flex>
);

const BankAccountCard = ({
    account,
    onRemove,
}: {
    account: BankAccount;
    onRemove: (account: BankAccount) => void;
}) => {
    const masked = maskAccountNumber(account.accountNumber);
    return (
        <Flex vertical gap={12} className="h-full rounded-xl border border-borderGray px-4 py-3">
            <Flex align="center" gap={12}>
                <Flex
                    align="center"
                    justify="center"
                    className="size-10 shrink-0 rounded-full bg-bgLightPink"
                >
                    <img src={bankIcon} alt="" className="size-4" />
                </Flex>
                <Flex vertical className="min-w-0 flex-1">
                    <Text
                        className="truncate text-sm font-medium text-textHeadings"
                        title={account.accountName}
                    >
                        {account.accountName}
                    </Text>
                    <Text className="text-xs text-textGreyLight">
                        {masked} · {account.ifsc}
                    </Text>
                </Flex>
                <Tooltip title="Remove account">
                    <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label={`Remove account ${masked}`}
                        onClick={() => onRemove(account)}
                    />
                </Tooltip>
            </Flex>
            <Flex gap={12} className="border-t border-borderDivider pt-3">
                <AccountDetail label="Account number" value={masked} />
                <AccountDetail label="IFSC code" value={account.ifsc} />
            </Flex>
        </Flex>
    );
};

const PANEL_VARIANTS = {
    funds: {
        title: 'Whitelisted bank accounts',
        subtitle: (count: number) =>
            `Money can be loaded only from these accounts. ${count} of ${MAX_WHITELISTED_ACCOUNTS} used.`,
        addLabel: 'Add account',
        addSize: 'middle',
        cardColumns: { xs: 24, md: 12 },
    },
    settings: {
        title: 'Bank accounts',
        subtitle: (count: number) =>
            `Whitelisted to fund the wallet. ${count} of ${MAX_WHITELISTED_ACCOUNTS} used.`,
        addLabel: 'Add Bank Account',
        addSize: 'small',
        cardColumns: { xs: 24 },
    },
} as const;

interface BankAccountsPanelProps {
    variant?: keyof typeof PANEL_VARIANTS;
    onAccountsChange?: () => void;
}

const BankAccountsPanel = ({ variant = 'funds', onAccountsChange }: BankAccountsPanelProps) => {
    const layout = PANEL_VARIANTS[variant];
    const { data: accounts, isLoading, refresh, retry } = useCtrlPayResource(getBankAccounts);
    const { run, isSubmitting } = useCtrlPayMutation();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [removing, setRemoving] = useState<BankAccount | null>(null);
    const count = accounts?.length ?? 0;

    const handleAdd = async (account: BankAccount): Promise<boolean> => {
        const added = await run(
            () => addBankAccount(account),
            'Bank account whitelisted successfully.'
        );
        if (added) {
            refresh();
            onAccountsChange?.();
        }
        return added;
    };

    const handleRemove = async () => {
        if (!removing) return;
        const removed = await run(
            () => removeBankAccount(removing.accountNumber),
            'Bank account removed successfully.'
        );
        if (removed) {
            setRemoving(null);
            refresh();
            onAccountsChange?.();
        }
    };

    const renderAccounts = () => {
        if (isLoading) return <Skeleton active avatar paragraph={{ rows: 2 }} />;
        if (!accounts) {
            return <LoadFailed message="We could not load your bank accounts." onRetry={retry} />;
        }
        if (accounts.length === 0) {
            return (
                <Flex justify="center" className="py-10">
                    <EmptyState
                        title="No bank account yet"
                        body="Whitelist a company account to start loading the wallet."
                    />
                </Flex>
            );
        }
        return (
            <Row gutter={[12, 12]} align="stretch">
                {accounts.map(account => (
                    <Col key={account.accountNumber} {...layout.cardColumns}>
                        <BankAccountCard account={account} onRemove={setRemoving} />
                    </Col>
                ))}
            </Row>
        );
    };

    return (
        <SectionCard
            title={layout.title}
            subtitle={layout.subtitle(count)}
            action={
                <Button
                    type="primary"
                    size={layout.addSize}
                    icon={<PlusOutlined />}
                    onClick={() => setIsAddOpen(true)}
                    disabled={isLoading || count >= MAX_WHITELISTED_ACCOUNTS}
                    className="font-medium"
                >
                    {layout.addLabel}
                </Button>
            }
        >
            {renderAccounts()}
            <AddBankAccountModal
                open={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onSubmit={handleAdd}
            />
            <ConfirmActionModal
                open={Boolean(removing)}
                title="Remove this bank account?"
                description={
                    removing
                        ? `Loads from ${maskAccountNumber(
                              removing.accountNumber
                          )} will be returned once it is removed. You can whitelist it again later.`
                        : ''
                }
                confirmLabel="Remove"
                danger
                loading={isSubmitting}
                onCancel={() => setRemoving(null)}
                onConfirm={handleRemove}
            />
        </SectionCard>
    );
};

export default BankAccountsPanel;
