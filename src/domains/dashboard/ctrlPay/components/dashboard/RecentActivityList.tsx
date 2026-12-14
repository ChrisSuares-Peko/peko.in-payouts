import { Flex, Image, Tooltip, Typography } from 'antd';

import MoreTransactions from '@assets/svg/moretransactions.svg';

import { WalletTransaction } from '../../types';
import { formatLongDate, formatTime } from '../../utils/format';
import { AmountCell } from '../common/TransactionCells';

const { Text } = Typography;

const RecentActivityList = ({ transactions }: { transactions: WalletTransaction[] }) => {
    if (transactions.length === 0) {
        return (
            <Flex vertical align="center" className="my-10">
                <Image src={MoreTransactions} alt="" preview={false} width="30%" />
                <Text className="pt-4 text-sm text-textGreyLight">No recent transactions</Text>
            </Flex>
        );
    }

    return (
        <ul className="m-0 flex list-none flex-col gap-4 p-0 md:gap-10">
            {transactions.map(txn => (
                <li
                    key={txn.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-solid border-borderCard px-4 py-3 md:border-none md:p-0"
                >
                    <Flex vertical gap={8} className="min-w-0">
                        <Tooltip title={txn.counterpartyName} trigger={['hover', 'click']}>
                            <Text className="truncate text-sm text-textHeadings">
                                {txn.counterpartyName || '—'}
                            </Text>
                        </Tooltip>
                        <Flex gap={10}>
                            <Text className="whitespace-nowrap text-xs text-textGreyLight">
                                {formatTime(txn.createdAt)}
                            </Text>
                            <Text className="whitespace-nowrap text-xs text-textGreyLight">
                                {formatLongDate(txn.createdAt)}
                            </Text>
                        </Flex>
                    </Flex>
                    <AmountCell txn={txn} className="shrink-0 text-right md:text-base" />
                </li>
            ))}
        </ul>
    );
};

export default RecentActivityList;
