import { useMemo } from 'react';

import { Card, Steps } from 'antd';
import type { StepProps } from 'antd';

import { GetInvoiceByIdResponse } from '../../types/invoice';
import { formatDate } from '../../utils/helperFunctions';
import { isOverdueWithPartialPayment } from '../../utils/invoiceStatus';

interface Props {
    invoiceData: GetInvoiceByIdResponse | null;
}

// The last two steps are driven by the real invoice status so the timeline never
// contradicts the status badge (e.g. a PARTIAL invoice must not read "Not Paid").
const getPaymentSteps = (
    status: string | undefined,
    invoiceData: GetInvoiceByIdResponse | null
): { current: number; stepStatus: StepProps['status']; steps: StepProps[] } => {
    const invoiceAdded: StepProps = {
        title: 'Invoice Added',
        description: formatDate(invoiceData?.invoiceDate),
    };

    switch (status) {
        case 'PAID':
            return {
                current: 2,
                stepStatus: 'finish',
                steps: [
                    invoiceAdded,
                    { title: 'Payment Pending' },
                    { title: 'Paid', description: formatDate(invoiceData?.paymentDate) },
                ],
            };
        case 'PARTIAL':
            return {
                current: 1,
                stepStatus: 'process',
                steps: [invoiceAdded, { title: 'Partially Paid' }, { title: 'Fully Paid' }],
            };
        case 'OVERDUE':
            return {
                current: 1,
                stepStatus: 'error',
                steps: [
                    invoiceAdded,
                    {
                        title: isOverdueWithPartialPayment(status, invoiceData?.amountPaid)
                            ? 'Overdue · Partially Paid'
                            : 'Overdue',
                        description: formatDate(invoiceData?.dueDate),
                    },
                    { title: 'Paid' },
                ],
            };
        case 'CANCELLED':
            return {
                current: 1,
                stepStatus: 'error',
                steps: [invoiceAdded, { title: 'Cancelled' }],
            };
        default:
            return {
                current: 1,
                stepStatus: 'process',
                steps: [invoiceAdded, { title: 'Payment Pending' }, { title: 'Paid' }],
            };
    }
};

const InvoiceTimeline = ({ invoiceData }: Props) => {
    const { current, stepStatus, steps } = useMemo(
        () => getPaymentSteps(invoiceData?.status, invoiceData),
        [invoiceData]
    );

    return (
        <Card className="w-full rounded-2xl">
            <Steps
                current={current}
                status={stepStatus}
                size="small"
                items={steps}
                labelPlacement="vertical"
            />
        </Card>
    );
};

export default InvoiceTimeline;
