import type { ReactNode } from 'react';

import { Alert, Button, Flex, Form, Modal, Spin, Typography } from 'antd';
import { FormikProvider } from 'formik';

import InputTextArea from '@components/atomic/inputs/InputTextArea';
import SelectInput from '@components/atomic/inputs/SelectInput';

import { CANCEL_REASON_OPTIONS, CANCEL_REMARK_MAX_LENGTH } from '../../constants/cancelInvoice';
import useCancelDocument from '../../hooks/cancelledInvoices/useCancelDocument';

interface CancelDocumentModalProps {
    open: boolean;
    documentId: string | null;
    documentNumber?: string;
    documentType: 'INVOICE' | 'CREDIT_NOTE';
    onClose: () => void;
    // Called once the document is cancelled (the dialog closes itself first).
    onCancelled: () => void;
    // When blocked, offers a "Go to invoice" button (e.g. from the list) to clear the blockers.
    onViewDocument?: () => void;
}

const COPY = {
    INVOICE: {
        label: 'invoice',
        note: "This will move the invoice to Cancelled Invoices. The invoice number stays reserved and won't be reused. You can restore it anytime.",
    },
    CREDIT_NOTE: {
        label: 'credit note',
        note: "This can't be undone. The credit note's amount will be added back to the invoice's amount due.",
    },
};

const CancelDocumentModal = ({
    open,
    documentId,
    documentNumber,
    documentType,
    onClose,
    onCancelled,
    onViewDocument,
}: CancelDocumentModalProps) => {
    const { formik, isChecking, checkFailed, blockers } = useCancelDocument({
        open,
        documentId,
        onCancelled: () => {
            onClose();
            onCancelled();
        },
    });
    const { label, note } = COPY[documentType];
    const isBlocked = blockers.length > 0;
    const showForm = !isChecking && !checkFailed && !isBlocked;
    const { isSubmitting } = formik;

    let footer: ReactNode[] = [
        <Button key="close" onClick={onClose}>
            Close
        </Button>,
    ];
    if (isBlocked && onViewDocument) {
        footer.push(
            <Button key="view" type="primary" danger onClick={onViewDocument}>
                Go to {label}
            </Button>
        );
    }
    if (showForm) {
        footer = [
            <Button key="keep" onClick={onClose} disabled={isSubmitting}>
                Keep {label}
            </Button>,
            <Button
                key="cancel"
                type="primary"
                danger
                loading={isSubmitting}
                onClick={() => formik.handleSubmit()}
            >
                Cancel {label}
            </Button>,
        ];
    }

    return (
        <Modal
            open={open}
            onCancel={isSubmitting ? undefined : onClose}
            maskClosable={!isSubmitting}
            closable={!isSubmitting}
            title={`Cancel ${label}${documentNumber ? ` ${documentNumber}` : ''}?`}
            footer={isChecking ? null : footer}
            width={480}
            centered
            destroyOnHidden
        >
            {isChecking && (
                <Flex justify="center" className="py-8">
                    <Spin />
                </Flex>
            )}

            {checkFailed && (
                <Typography.Text type="secondary">
                    Couldn&apos;t check this {label}. Please close and try again.
                </Typography.Text>
            )}

            {!isChecking && isBlocked && (
                <Alert
                    type="warning"
                    showIcon
                    message={`This ${label} can't be cancelled yet`}
                    description={
                        <Flex vertical gap={8} className="pt-1">
                            <ul className="list-disc pl-4 m-0">
                                {blockers.map(blocker => (
                                    <li key={blocker.type}>{blocker.message}</li>
                                ))}
                            </ul>
                            {documentType === 'INVOICE' && (
                                <Typography.Text>
                                    Once these are cleared, you can cancel this invoice.
                                </Typography.Text>
                            )}
                        </Flex>
                    }
                />
            )}

            {showForm && (
                <FormikProvider value={formik}>
                    <Form layout="vertical" component="div" className="pt-2">
                        <SelectInput
                            name="reason"
                            label="Reason"
                            placeholder="Select a reason"
                            options={CANCEL_REASON_OPTIONS}
                            isRequired
                        />
                        <InputTextArea
                            name="remark"
                            label="Remark"
                            placeholder={
                                formik.values.reason === 'OTHER'
                                    ? 'Tell us why this is being cancelled'
                                    : 'Optional'
                            }
                            isRequired={formik.values.reason === 'OTHER'}
                            maxLength={CANCEL_REMARK_MAX_LENGTH}
                            autoSize={{ minRows: 2, maxRows: 4 }}
                            showCount
                        />
                        <Typography.Text type="secondary" className="text-xs">
                            {note}
                        </Typography.Text>
                    </Form>
                </FormikProvider>
            )}
        </Modal>
    );
};

export default CancelDocumentModal;
