import { Typography } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';

import CtrlPayPill from './CtrlPayPill';
import { WalletTransaction } from '../../types';
import { TRANSACTION_STATUS_TONE } from '../../utils/constants';
import { formatDate, formatTime } from '../../utils/format';
import { describeFailure, formatTransactionAmount, movesBalance } from '../../utils/transactions';

const { Text } = Typography;

export const DateTimeCell = ({ iso }: { iso: string }) => (
    <div className="flex flex-col">
        <Text className="whitespace-nowrap text-sm text-textHeadings">{formatDate(iso)}</Text>
        <Text className="whitespace-nowrap text-xs text-textGreyLight">{formatTime(iso)}</Text>
    </div>
);

export const CounterpartyCell = ({ name, vpa }: { name: string; vpa: string }) => (
    <div className="flex min-w-0 flex-col">
        <Text className="text-sm font-medium text-textHeadings">{name}</Text>
        {vpa && <Text className="text-xs text-textGreyLight">{vpa}</Text>}
    </div>
);

export const AmountCell = ({ txn, className }: { txn: WalletTransaction; className?: string }) => (
    <Text
        className={cn(
            'whitespace-nowrap text-sm font-medium',
            txn.kind === 'Load' && movesBalance(txn) ? 'text-success' : 'text-textHeadings',
            className
        )}
    >
        {formatTransactionAmount(txn)}
    </Text>
);

export const StatusCell = ({ txn }: { txn: WalletTransaction }) => (
    <CtrlPayPill
        label={txn.status}
        tone={TRANSACTION_STATUS_TONE[txn.status]}
        tooltip={txn.status === 'Failed' ? describeFailure(txn.reference) : undefined}
    />
);
