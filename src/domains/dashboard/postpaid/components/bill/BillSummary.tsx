import {
    CalendarOutlined,
    ClockCircleOutlined,
    FileTextOutlined,
    GiftOutlined,
    WalletOutlined,
} from '@ant-design/icons';
import { Flex } from 'antd';

import { StatTile } from '@components/molecular/postpaidUi';

import { BillDetail } from '../../types';
import { formatDate, formatMoney } from '../../utils/applicationMeta';
import { shortPeriodLabel } from '../../utils/billMeta';
import { toPaise } from '../../utils/walletMeta';

const BillSummary = ({ bill }: { bill: BillDetail }) => (
    <Flex gap={16} wrap>
        <StatTile
            tone="peach"
            icon={<CalendarOutlined />}
            label="Billing period"
            value={shortPeriodLabel(bill)}
        />
        <StatTile
            tone="lavender"
            icon={<FileTextOutlined />}
            label="Transactions"
            value={bill.transactionCount}
        />
        <StatTile
            tone="mint"
            icon={<WalletOutlined />}
            label={bill.issued ? 'Amount due' : 'Spend so far'}
            value={formatMoney(bill.amountDue)}
        />
        <StatTile
            tone="lilac"
            icon={<ClockCircleOutlined />}
            label={bill.issued ? 'Due date' : 'Issued on'}
            value={formatDate(bill.issued ? bill.dueDate : bill.issueDate)}
        />
        {toPaise(bill.creditCarried) > 0 && (
            <StatTile
                tone="peach"
                icon={<GiftOutlined />}
                label="Carried to next bill"
                value={formatMoney(bill.creditCarried)}
            />
        )}
    </Flex>
);

export default BillSummary;
