import { useState } from 'react';

import { BulbOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';

import RequestBankUpdateModal from './RequestBankUpdateModal';
import { EmployeeBankDetails } from '../../api/onboarding';

const { Text } = Typography;

const FALLBACK = '—';

const mask = (value?: string | null) => (value ? `•••• •••• •••• ${value.slice(-4)}` : FALLBACK);

const Divider = () => <div className="border-t border-[#f0f0f0]" />;

interface BankDetailsTabProps {
    bankDetails?: EmployeeBankDetails | null;
    bankAccounts?: EmployeeBankDetails[];
    bankUpdateRequestPending?: boolean;
    onRequestSubmitted?: () => void;
}

const BankDetailsTab = ({
    bankDetails,
    bankAccounts,
    bankUpdateRequestPending,
    onRequestSubmitted,
}: BankDetailsTabProps) => {
    // The card whose "Request Bank Update" was clicked; null = modal closed.
    const [editingAccount, setEditingAccount] = useState<EmployeeBankDetails | null>(null);
    // Older API responses only carry the single default account — render that (or one empty card).
    const accounts: EmployeeBankDetails[] = bankAccounts?.length
        ? bankAccounts
        : [bankDetails ?? {}];
    const hasDefaultAccount = accounts.some(account => account.isDefaultAccount);
    const requestPending = !!bankUpdateRequestPending;

    return (
        <div className="bg-white rounded-3xl shadow-[0px_1.66px_16.56px_1.52px_rgba(0,0,0,0.06)] px-8 py-8">
            <Flex align="center" className="mb-5">
                <Text className="text-xl font-semibold text-black">Bank Details</Text>
            </Flex>

            {requestPending && (
                <Flex
                    align="center"
                    gap={8}
                    className="px-4 py-3 rounded-xl mb-5"
                    style={{ backgroundColor: '#FFF7E6', border: '0.5px solid #FFE7BA' }}
                >
                    <ClockCircleOutlined style={{ color: '#B26A00' }} />
                    <Text className="text-xs font-medium" style={{ color: '#B26A00' }}>
                        Your bank account update request is under HR review and will be reflected
                        after approval.
                    </Text>
                </Flex>
            )}

            <Flex vertical gap={20}>
                {accounts.map((account, index) => {
                    // Falls back to the first card when no account is flagged default (legacy data / empty state).
                    const isSalaryAccount =
                        !!account.isDefaultAccount || (index === 0 && !hasDefaultAccount);
                    const hasAccountData = Boolean(
                        account.bankName || account.ifscCode || account.accountNumber
                    );
                    return (
                        <div
                            key={account._id || account.accountNumber || index}
                            className="rounded-[20px] border-[0.5px] border-[#cccccc]/80 p-[30px]"
                        >
                            <Flex justify="space-between" align="center" className="mb-4">
                                <Flex align="center" gap={12}>
                                    <Text className="text-[12px] font-medium text-gray-400 uppercase">
                                        {isSalaryAccount
                                            ? 'Salary Account Details'
                                            : 'Other Account'}
                                    </Text>
                                    {isSalaryAccount && hasAccountData && (
                                        <Flex
                                            align="center"
                                            gap={6}
                                            className="px-3 py-1 rounded-full"
                                            style={{
                                                color: '#43b75d',
                                                backgroundColor: '#ecfdf5',
                                                border: '0.5px solid #c8f3df',
                                            }}
                                        >
                                            <Text
                                                style={{ color: '#43b75d' }}
                                                className="text-xs font-medium"
                                            >
                                                Active
                                            </Text>
                                        </Flex>
                                    )}
                                </Flex>
                                {/* One open bank request at a time (backend rule), so a pending request locks every card. */}
                                <Button
                                    danger={!requestPending}
                                    disabled={requestPending}
                                    size="large"
                                    className="rounded-lg text-[12px] w-[150px] h-[41.5px] whitespace-nowrap"
                                    onClick={() => setEditingAccount(account)}
                                >
                                    {requestPending ? 'Request sent to HR' : 'Request Bank Update'}
                                </Button>
                            </Flex>

                            <Flex vertical gap={12}>
                                <Flex justify="space-between">
                                    <Text className="text-sm text-gray-500">
                                        Account Holder Name
                                    </Text>
                                    <Text className="text-sm font-medium text-black">
                                        {account.accountName || FALLBACK}
                                    </Text>
                                </Flex>
                                <Divider />
                                <Flex justify="space-between">
                                    <Text className="text-sm text-gray-500">Bank Name</Text>
                                    <Text className="text-sm font-medium text-black">
                                        {account.bankName || FALLBACK}
                                    </Text>
                                </Flex>
                                <Divider />
                                <Flex justify="space-between">
                                    <Text className="text-sm text-gray-500">IFSC Code</Text>
                                    <Text className="text-sm font-medium text-black">
                                        {mask(account.ifscCode)}
                                    </Text>
                                </Flex>
                                <Divider />
                                <Flex justify="space-between">
                                    <Text className="text-sm text-gray-500">Account Number</Text>
                                    <Text className="text-sm font-medium text-black">
                                        {mask(account.accountNumber)}
                                    </Text>
                                </Flex>
                            </Flex>
                        </div>
                    );
                })}

                <Flex
                    align="center"
                    gap={10}
                    className="px-4 py-4 rounded-xl"
                    style={{ background: '#f9f6ff' }}
                >
                    <div
                        className="flex items-center justify-center w-8 h-8 rounded-full shrink-0"
                        style={{ background: '#6f3ed8' }}
                    >
                        <BulbOutlined style={{ color: '#ffffff' }} />
                    </div>
                    <Text className="text-xs text-gray-600">
                        To update your bank details, contact HR or submit a request below. Changes
                        typically take up to 3 business days to process.
                    </Text>
                </Flex>
            </Flex>

            <RequestBankUpdateModal
                open={!!editingAccount}
                onClose={() => setEditingAccount(null)}
                bankDetails={editingAccount}
                onSuccess={onRequestSubmitted}
            />
        </div>
    );
};

export default BankDetailsTab;
