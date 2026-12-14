import { useMemo } from 'react';

import type { StepProps } from 'antd';
import { Card, Steps } from 'antd';

import { TIMELINE_CONFIG, FINAL_STATUSES } from '../../constants/documentDetails';
import { GetDocumentById } from '../../types/documentDetails';
import { DocumentType } from '../../types/documents';
import { isOverdueWithPartialPayment } from '../../utils/documentStatus';
import { formatDate } from '../../utils/helperFunctions';

interface Props {
    documentData: GetDocumentById | null;
    documentType: DocumentType;
}

interface TimelineState {
    current: number;
    stepStatus: StepProps['status'];
    steps: StepProps[];
}

// Invoices: the last two steps follow the real status so the timeline never contradicts the
// status badge (e.g. a PARTIAL invoice must not read "Not Paid"). Same as Invoicing.
const getInvoiceSteps = (documentData: GetDocumentById | null): TimelineState => {
    const status = documentData?.status;
    const invoiceAdded: StepProps = {
        title: 'Invoice Added',
        description: formatDate(documentData?.documentDate),
    };

    switch (status) {
        case 'PAID':
            return {
                current: 2,
                stepStatus: 'finish',
                steps: [
                    invoiceAdded,
                    { title: 'Payment Pending' },
                    { title: 'Paid', description: formatDate(documentData?.paymentDate) },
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
                        title: isOverdueWithPartialPayment(status, documentData?.amountPaid)
                            ? 'Overdue · Partially Paid'
                            : 'Overdue',
                        description: formatDate(documentData?.dueDate),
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

// Sales orders: Created → Processing → Completed, or Converted to Invoice.
const getSalesOrderSteps = (documentData: GetDocumentById | null): TimelineState => {
    const config = TIMELINE_CONFIG.SALES_ORDER;
    const status = documentData?.status;
    const isConverted = status === 'CONVERTED';
    const isFinal = isConverted || status === FINAL_STATUSES.SALES_ORDER;
    return {
        current: isFinal ? 2 : 1,
        stepStatus: isFinal ? 'finish' : 'process',
        steps: [
            { title: config.steps[0], description: formatDate(documentData?.documentDate) },
            { title: config.steps[1] },
            {
                title: isConverted ? 'Converted to Invoice' : config.finalStep(status),
                description: isFinal ? formatDate(documentData?.updatedAt) : undefined,
            },
        ],
    };
};

const DocumentTimeline = ({ documentData, documentType }: Props) => {
    const { current, stepStatus, steps } = useMemo(
        () =>
            documentType === 'INVOICE'
                ? getInvoiceSteps(documentData)
                : getSalesOrderSteps(documentData),
        [documentData, documentType]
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

export default DocumentTimeline;
