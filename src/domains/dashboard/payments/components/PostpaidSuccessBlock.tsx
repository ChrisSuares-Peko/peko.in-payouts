import { Button, Flex, Skeleton, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { KeyValueTable, Note } from '@components/molecular/postpaidUi';
import { paths } from '@src/routes/paths';

import usePostpaidWallet from '../../postpaid/hooks/usePostpaidWallet';
import { formatDate, formatMoney } from '../../postpaid/utils/applicationMeta';
import { monthName } from '../../postpaid/utils/walletMeta';

type PostpaidSuccessBlockProps = {
    amount: number;
    serviceProvider?: string;
};

const PostpaidSuccessBlock = ({ amount, serviceProvider }: PostpaidSuccessBlockProps) => {
    const navigate = useNavigate();
    const { wallet, isLoading } = usePostpaidWallet();

    if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} className="lg:w-2/3" />;
    if (!wallet) return null;

    const month = monthName(wallet.currentMonth.billMonth);
    // Autopay is not offered for now; the autopay line stays here for when it returns.
    // const settlement =
    //     wallet.autopayEnabled && wallet.autopayCard
    //         ? `Autopay charges ${wallet.autopayCard.cardBrand || 'your card'} •• ${wallet.autopayCard.last4 || '••••'} on that day.`
    //         : 'Pay it by bank transfer on or before that day.';
    const settlement = 'Pay it by bank transfer on or before that day.';

    return (
        <Flex vertical align="center" gap={16} className="w-full max-w-[760px]">
            <Typography.Text className="text-center text-sm leading-[22px] text-inkMuted">
                {serviceProvider ? `${serviceProvider} has been paid. ` : ''}
                {formatMoney(amount)} is added to your {month} Postpaid bill.
            </Typography.Text>
            <Button type="primary" onClick={() => navigate(paths.dashboard.postpaid)}>
                View Peko Postpaid
            </Button>
            <Flex
                vertical
                gap={16}
                className="w-full rounded-2xl bg-impactReportCardBg px-10 py-6 text-left"
            >
                <KeyValueTable
                    rows={[
                        { key: 'paidWith', label: 'Paid with', value: 'Peko Postpaid' },
                        {
                            key: 'added',
                            label: `Added to ${month} bill`,
                            value: formatMoney(amount),
                        },
                        {
                            key: 'soFar',
                            label: `${month} bill so far`,
                            value: formatMoney(wallet.currentMonth.amount),
                        },
                        {
                            key: 'available',
                            label: 'Available credit',
                            value: formatMoney(wallet.available),
                        },
                    ]}
                />
                <Note
                    tone="warning"
                    message={`Due ${formatDate(wallet.currentMonth.dueDate)}. ${settlement}`}
                />
            </Flex>
        </Flex>
    );
};

export default PostpaidSuccessBlock;
