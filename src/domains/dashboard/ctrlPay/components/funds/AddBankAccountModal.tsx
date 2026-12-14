import { Button, Form, Modal, Typography } from 'antd';
import { Formik } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';
import {
    MODAL_CLOSE_ICON,
    ROUNDED_MODAL_CLASSNAMES,
} from '@domains/dashboard/corporateCards/components/common/modalProps';

import { AddBankAccountValues, addBankAccountSchema } from '../../schema/addBankAccountSchema';
import { ACCOUNT_NAME_SPECIAL_CHARACTERS } from '../../schema/validations';
import { BankAccount } from '../../types';
import IssuedByMswipe from '../common/IssuedByMswipe';

const { Title, Text } = Typography;

const INITIAL_VALUES: AddBankAccountValues = {
    accountName: '',
    accountNumber: '',
    confirmAccountNumber: '',
    ifsc: '',
};

interface AddBankAccountModalProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (account: BankAccount) => Promise<boolean>;
}

const AddBankAccountModal = ({ open, onClose, onSubmit }: AddBankAccountModalProps) => (
    <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        centered
        width={480}
        destroyOnHidden
        classNames={ROUNDED_MODAL_CLASSNAMES}
        closeIcon={MODAL_CLOSE_ICON}
    >
        {open && (
            <Formik<AddBankAccountValues>
                initialValues={INITIAL_VALUES}
                validationSchema={addBankAccountSchema}
                validateOnMount
                onSubmit={async values => {
                    const added = await onSubmit({
                        accountName: values.accountName,
                        accountNumber: values.accountNumber,
                        ifsc: values.ifsc,
                    });
                    if (added) onClose();
                }}
            >
                {({ submitForm, isValid, isSubmitting }) => (
                    <Form layout="vertical" onFinish={submitForm} className="flex flex-col">
                        <div className="mb-5 flex flex-col gap-2">
                            <Title level={4} className="!mb-0 !text-textHeadings">
                                Add a bank account
                            </Title>
                            <Text className="text-sm text-textBody">
                                Only money sent from a whitelisted account is credited to the
                                wallet. Transfers from any other account are returned.
                            </Text>
                        </div>
                        <TextInput
                            name="accountName"
                            label="Account holder name"
                            isRequired
                            type="text"
                            placeholder="As shown on the bank statement"
                            convertToUppercase
                            allowAlphabetsNumberAndSpecialCharacters={
                                ACCOUNT_NAME_SPECIAL_CHARACTERS
                            }
                            maxLength={100}
                        />
                        <TextInput
                            name="accountNumber"
                            label="Account number"
                            isRequired
                            type="text"
                            placeholder="Enter the account number"
                            allowNumbersOnly
                            maxLength={18}
                        />
                        <TextInput
                            name="confirmAccountNumber"
                            label="Re-enter account number"
                            isRequired
                            type="text"
                            placeholder="Enter the account number again"
                            allowNumbersOnly
                            disablePaste
                            maxLength={18}
                        />
                        <TextInput
                            name="ifsc"
                            label="IFSC"
                            isRequired
                            type="text"
                            placeholder="e.g. HDFC0000240"
                            convertToUppercase
                            allowAlphabetsAndNumbersOnly
                            maxLength={11}
                        />
                        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Button
                                danger
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="font-medium"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="primary"
                                htmlType="submit"
                                disabled={!isValid}
                                loading={isSubmitting}
                                className="font-medium"
                            >
                                Add account
                            </Button>
                        </div>
                        <IssuedByMswipe />
                    </Form>
                )}
            </Formik>
        )}
    </Modal>
);

export default AddBankAccountModal;
