import { ReactNode } from 'react';

import { Button, Flex } from 'antd';
import { useNavigate } from 'react-router-dom';

import { DetailStat, SectionCard } from '@components/molecular/postpaidUi';

import { BillDetail } from '../../types';
import { PAYMENT_METHOD_LABELS, formatDate, formatMoney } from '../../utils/applicationMeta';
import { statementPath } from '../../utils/billMeta';

type BillPaymentCardProps = {
    bill: BillDetail;
    actions?: ReactNode;
};

const BillPaymentCard = ({ bill, actions }: BillPaymentCardProps) => {
    const navigate = useNavigate();
    // Autopay is not offered for now; every bill is paid by bank transfer.
    // const card = bill.autopayCard;
    // const method =
    //     bill.autopayEnabled && card
    //         ? `${card.cardBrand || 'Card'} •• ${card.last4 || '••••'}`
    //         : PAYMENT_METHOD_LABELS[bill.paymentMethod];
    const method = PAYMENT_METHOD_LABELS.bankTransfer;
    return (
        <SectionCard title="Payment details">
            <Flex align="end" wrap className="gap-x-12 gap-y-6">
                <DetailStat
                    label={bill.issued ? 'Total amount due' : 'Spend so far'}
                    value={formatMoney(bill.amountDue)}
                />
                <DetailStat
                    label={bill.issued ? 'Due date' : 'Issued on'}
                    value={formatDate(bill.issued ? bill.dueDate : bill.issueDate)}
                />
                {/* <DetailStat label={bill.autopayEnabled && card ? 'Autopay card' : 'Payment method'} value={method} /> */}
                <DetailStat label="Payment method" value={method} />
                <Flex justify="end" gap={8} wrap className="flex-[1_1_280px]">
                    {bill.issued && (
                        <Button
                            size="large"
                            onClick={() => navigate(statementPath(bill.billMonth))}
                        >
                            View statement
                        </Button>
                    )}
                    {actions}
                </Flex>
            </Flex>
        </SectionCard>
    );
};

export default BillPaymentCard;
