import { Alert, Button, Typography } from 'antd';

import DrawerModal from '@components/atomic/DrawerModal';

import { WalletTransaction } from '../../types';
import { formatDate, formatInr, formatTime } from '../../utils/format';
import { parseFailureCodes } from '../../utils/transactions';
import DetailRow from '../common/DetailRow';
import IssuedByMswipe from '../common/IssuedByMswipe';
import { AmountCell, StatusCell } from '../common/TransactionCells';

const { Title, Text } = Typography;

interface TransactionDetailDrawerProps {
    transaction: WalletTransaction | null;
    onClose: () => void;
}

const TransactionDetailDrawer = ({ transaction, onClose }: TransactionDetailDrawerProps) => {
    const isSpend = transaction?.kind === 'Spend';
    const failureCodes =
        transaction?.status === 'Failed' ? parseFailureCodes(transaction.reference) : [];

    return (
        <DrawerModal
            open={transaction !== null}
            handleCancel={onClose}
            modalTitle={isSpend ? 'Spend details' : 'Load details'}
            closeIcon
            footer={
                <div className="flex flex-col gap-2 py-2">
                    <Button onClick={onClose} className="font-medium">
                        Close
                    </Button>
                    <IssuedByMswipe />
                </div>
            }
        >
            {transaction && (
                <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2 rounded-xl bg-surfaceGray p-4">
                        <Title level={5} className="!mb-0 !text-textHeadings">
                            {transaction.counterpartyName}
                        </Title>
                        <div className="flex flex-wrap items-center gap-2">
                            <AmountCell txn={transaction} />
                            <StatusCell txn={transaction} />
                        </div>
                        <Text className="text-xs text-textGreyLight">
                            {formatDate(transaction.createdAt)} ·{' '}
                            {formatTime(transaction.createdAt)}
                        </Text>
                    </div>

                    {failureCodes.length > 0 && (
                        <Alert
                            type="error"
                            showIcon
                            message="This payment failed and the wallet was not debited"
                            description={
                                <ul className="m-0 list-none p-0">
                                    {failureCodes.map(({ code, reason }) => (
                                        <li key={code}>
                                            {code}
                                            {reason ? `: ${reason}` : ''}
                                        </li>
                                    ))}
                                </ul>
                            }
                        />
                    )}

                    <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                        <DetailRow
                            label={isSpend ? 'Paid to' : 'Received from'}
                            value={transaction.counterpartyName || '—'}
                        />
                        <DetailRow label="UPI ID" value={transaction.counterpartyVpa || '—'} />
                        <DetailRow label="Method" value={transaction.methodLabel || '—'} />
                        <DetailRow label="Transaction ID" value={transaction.reference} copyable />
                        <DetailRow
                            label="UPI RRN"
                            value={transaction.upiRrn || '—'}
                            copyable={Boolean(transaction.upiRrn)}
                        />
                        <DetailRow
                            label="Balance after"
                            value={
                                transaction.balanceAfter === null
                                    ? '—'
                                    : formatInr(transaction.balanceAfter)
                            }
                        />
                        <div className="sm:col-span-2">
                            <DetailRow label="Note" value={transaction.note || '—'} />
                        </div>
                    </div>
                </div>
            )}
        </DrawerModal>
    );
};

export default TransactionDetailDrawer;
