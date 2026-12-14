import { ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Flex, Form, Modal, Typography } from 'antd';
import { Formik } from 'formik';

import TextAreaInput from '@components/atomic/inputs/TextAreaInput';

import { ManualJournalEvent } from '../../types/manualJournal';
import { VoidFormValues, voidEntrySchema } from '../ledgers/VendorEntryDrawers';

export const REVERT_JOURNAL_TEXT =
    'This deletes the entry from the books. Only once the books confirm is it taken off the order. It is not posted again by itself; to bring it back, record it from the Journal operation.';

type RevertJournalModalProps = {
    event: ManualJournalEvent | null;
    isLoading?: boolean;
    onCancel: () => void;
    onSubmit: (values: VoidFormValues) => void;
};

const RevertJournalModal = ({ event, isLoading, onCancel, onSubmit }: RevertJournalModalProps) => (
    <Formik
        initialValues={{ reason: '' }}
        validationSchema={voidEntrySchema}
        enableReinitialize
        onSubmit={values => onSubmit(values)}
    >
        {formik => (
            <Modal
                open={Boolean(event)}
                centered
                width={480}
                closeIcon={null}
                maskClosable={false}
                onCancel={onCancel}
                title={
                    <Flex gap={10} align="center">
                        <ExclamationCircleFilled className="text-xl text-red-600" />
                        <span>{event ? `Revert ${event.label}` : 'Revert'}</span>
                    </Flex>
                }
                footer={
                    <Flex justify="flex-end" gap={10}>
                        <Button
                            type="primary"
                            danger
                            loading={isLoading}
                            onClick={() => formik.submitForm()}
                        >
                            Revert entry
                        </Button>
                        <Button onClick={onCancel}>Keep it</Button>
                    </Flex>
                }
            >
                <Form layout="vertical">
                    <Typography.Paragraph className="!mb-2 text-[13px] text-textBody">
                        {REVERT_JOURNAL_TEXT}
                    </Typography.Paragraph>
                    {event?.journal?.providerJournalId && (
                        <Typography.Paragraph className="!mb-4 text-[13px] text-textBody">
                            Entry reference: {event.journal.providerJournalId}
                        </Typography.Paragraph>
                    )}
                    <TextAreaInput
                        name="reason"
                        label="Reason"
                        placeholder="Why is this entry being reverted?"
                        maxLength={200}
                        isRequired
                    />
                </Form>
            </Modal>
        )}
    </Formik>
);

export default RevertJournalModal;
