import {
    CalendarOutlined,
    CreditCardOutlined,
    FileTextOutlined,
    WalletOutlined,
} from '@ant-design/icons';
import { Flex } from 'antd';

import { StatTile } from '@components/molecular/postpaidUi';

import { PostpaidWallet } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { PAYMENT_METHOD_SHORT, monthName, toPaise } from '../../utils/walletMeta';

type StatCardsProps = {
    wallet: PostpaidWallet;
};

export const paymentTile = (wallet: PostpaidWallet) => {
    if (toPaise(wallet.totalDue) > 0) {
        return {
            label: `Total due, by ${PAYMENT_METHOD_SHORT.bankTransfer.toLowerCase()}`,
            value: formatMoney(wallet.totalDue),
        };
    }
    if (toPaise(wallet.creditBalance) > 0) {
        return {
            label: 'Credit balance, applied to your next bill',
            value: formatMoney(wallet.creditBalance),
        };
    }
    return {
        label: `Next payment, by ${PAYMENT_METHOD_SHORT.bankTransfer.toLowerCase()}`,
        value: formatDate(wallet.currentMonth.dueDate),
    };
};

const StatCards = ({ wallet }: StatCardsProps) => {
    const month = monthName(wallet.currentMonth.billMonth);
    const count = wallet.currentMonth.transactionCount;
    const payment = paymentTile(wallet);
    return (
        <Flex gap={16} wrap>
            <StatTile
                tone="peach"
                icon={<CreditCardOutlined />}
                label="Credit limit"
                value={formatMoney(wallet.creditLimit)}
            />
            <StatTile
                tone="lavender"
                icon={<WalletOutlined />}
                label="Available credit"
                value={formatMoney(wallet.available)}
            />
            <StatTile
                tone="mint"
                icon={<FileTextOutlined />}
                label={`${month} bill so far, ${count} ${count === 1 ? 'transaction' : 'transactions'}`}
                value={formatMoney(wallet.currentMonth.amount)}
            />
            <StatTile
                tone="lilac"
                icon={<CalendarOutlined />}
                // label={`Next payment, by ${PAYMENT_METHOD_SHORT[wallet.paymentMethod].toLowerCase()}`}
                label={payment.label}
                value={payment.value}
            />
        </Flex>
    );
};

export default StatCards;
