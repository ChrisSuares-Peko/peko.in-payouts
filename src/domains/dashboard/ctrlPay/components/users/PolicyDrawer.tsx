import { useRef } from 'react';

import { Alert, Button, Form, Typography } from 'antd';
import { Formik } from 'formik';

import DrawerModal from '@components/atomic/DrawerModal';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import {
    ExpensePolicyValues,
    POLICY_DESCRIPTION_MAX_LENGTH,
    POLICY_NAME_MAX_LENGTH,
    expensePolicySchema,
} from '../../schema/expensePolicySchema';
import { ExpensePolicy, PolicyChanges, PolicyFields } from '../../types/team';
import { merchantCategorySummary } from '../../utils/team';
import IssuedByMswipe from '../common/IssuedByMswipe';

const { Text } = Typography;

const AMOUNT_DIGITS = 7;

const EMPTY_VALUES: ExpensePolicyValues = {
    name: '',
    description: '',
    perTransactionLimit: '',
    monthlyLimit: '',
    noteAbove: '',
    receiptAbove: '',
    autoApproveBelow: '',
};

const amountValue = (amount: number | null): string => (amount ? String(amount) : '');

const valuesOf = (policy: ExpensePolicy | null): ExpensePolicyValues =>
    policy
        ? {
              name: policy.name,
              description: policy.description,
              perTransactionLimit: amountValue(policy.perTransactionLimit),
              monthlyLimit: amountValue(policy.monthlyLimit),
              noteAbove: amountValue(policy.noteAbove),
              receiptAbove: amountValue(policy.receiptAbove),
              autoApproveBelow: amountValue(policy.autoApproveBelow),
          }
        : EMPTY_VALUES;

const fieldsOf = (values: ExpensePolicyValues): PolicyFields => ({
    name: values.name.trim(),
    description: values.description.trim(),
    perTransactionLimit: Number(values.perTransactionLimit),
    monthlyLimit: Number(values.monthlyLimit),
    noteAbove: Number(values.noteAbove || 0),
    receiptAbove: Number(values.receiptAbove || 0),
    autoApproveBelow: Number(values.autoApproveBelow || 0),
});

const changesOf = (policy: ExpensePolicy, values: ExpensePolicyValues): Partial<PolicyFields> => {
    const next = fieldsOf(values);
    const previous = fieldsOf(valuesOf(policy));
    return Object.fromEntries(
        (Object.keys(next) as (keyof PolicyFields)[])
            .filter(key => next[key] !== previous[key])
            .map(key => [key, next[key]])
    );
};

interface PolicyDrawerProps {
    open: boolean;
    policy: ExpensePolicy | null;
    onClose: () => void;
    onCreate: (fields: PolicyFields & { submit: boolean }) => Promise<boolean>;
    onUpdate: (policy: ExpensePolicy, changes: PolicyChanges) => Promise<boolean>;
}

const PolicyDrawer = ({ open, policy, onClose, onCreate, onUpdate }: PolicyDrawerProps) => {
    const submitIntent = useRef(true);
    const isDraft = !policy || policy.draft;

    return (
        <Formik<ExpensePolicyValues>
            key={policy?.id ?? 'new'}
            initialValues={valuesOf(policy)}
            validationSchema={expensePolicySchema}
            validateOnMount
            onSubmit={async (values, { resetForm }) => {
                const submit = submitIntent.current;
                const saved = policy
                    ? await onUpdate(policy, {
                          ...changesOf(policy, values),
                          ...(policy.draft && submit ? { submit: true } : {}),
                      })
                    : await onCreate({ ...fieldsOf(values), submit });
                if (saved) {
                    resetForm();
                    onClose();
                }
            }}
        >
            {({ submitForm, isValid, isSubmitting, resetForm, values }) => {
                const handleClose = () => {
                    resetForm();
                    onClose();
                };
                const save = (submit: boolean) => {
                    submitIntent.current = submit;
                    submitForm();
                };
                const unchanged =
                    policy !== null && Object.keys(changesOf(policy, values)).length === 0;
                const submitting = submitIntent.current;

                return (
                    <DrawerModal
                        open={open}
                        handleCancel={handleClose}
                        modalTitle={policy ? `Edit ${policy.name}` : 'New expense policy'}
                        closeIcon
                        footer={
                            <div className="flex flex-col gap-2 py-2">
                                <div className="grid grid-cols-2 gap-3">
                                    {isDraft ? (
                                        <Button
                                            onClick={() => save(false)}
                                            disabled={!isValid || unchanged || isSubmitting}
                                            loading={isSubmitting && !submitting}
                                            className="font-medium"
                                        >
                                            Save as draft
                                        </Button>
                                    ) : (
                                        <Button
                                            danger
                                            onClick={handleClose}
                                            disabled={isSubmitting}
                                            className="font-medium"
                                        >
                                            Cancel
                                        </Button>
                                    )}
                                    <Button
                                        type="primary"
                                        onClick={() => save(true)}
                                        disabled={!isValid || (unchanged && !isDraft)}
                                        loading={isSubmitting && submitting}
                                        className="font-medium"
                                    >
                                        {policy && !policy.draft
                                            ? 'Save changes'
                                            : 'Save and submit'}
                                    </Button>
                                </div>
                                <IssuedByMswipe />
                            </div>
                        }
                    >
                        <Form layout="vertical" onFinish={() => save(true)}>
                            <div className="mb-5">
                                <Text className="text-sm text-textBody">
                                    A policy caps what each user on it can spend. Users get the
                                    policy you pick when you invite them, and you can move them to
                                    another one at any time.
                                </Text>
                            </div>
                            <TextInput
                                name="name"
                                label="Policy name"
                                isRequired
                                type="text"
                                placeholder="e.g. Field staff"
                                allowAlphabetsNumberAndSpecialCharacters={[
                                    ' ',
                                    '&',
                                    '(',
                                    ')',
                                    '_',
                                    '.',
                                    ',',
                                    "'",
                                    '/',
                                    '-',
                                ]}
                                maxLength={POLICY_NAME_MAX_LENGTH}
                            />
                            <TextAreaInput
                                name="description"
                                label="Description"
                                placeholder="What this policy is for"
                                maxLength={POLICY_DESCRIPTION_MAX_LENGTH}
                                showCount
                            />
                            <div className="mb-3">
                                <Text className="text-sm font-semibold text-textHeadings">
                                    Spending limits
                                </Text>
                            </div>
                            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                                <TextInput
                                    name="perTransactionLimit"
                                    label="Per transaction (₹)"
                                    isRequired
                                    type="text"
                                    placeholder="e.g. 5000"
                                    allowNumbersOnly
                                    maxLength={AMOUNT_DIGITS}
                                />
                                <TextInput
                                    name="monthlyLimit"
                                    label="Per month (₹)"
                                    isRequired
                                    type="text"
                                    placeholder="e.g. 50000"
                                    allowNumbersOnly
                                    maxLength={AMOUNT_DIGITS}
                                />
                            </div>
                            <div className="mb-3">
                                <Text className="text-sm font-semibold text-textHeadings">
                                    Checks on each payment
                                </Text>
                            </div>
                            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                                <TextInput
                                    name="noteAbove"
                                    label="Note needed above (₹)"
                                    type="text"
                                    placeholder="Leave blank for never"
                                    allowNumbersOnly
                                    maxLength={AMOUNT_DIGITS}
                                />
                                <TextInput
                                    name="receiptAbove"
                                    label="Receipt needed above (₹)"
                                    type="text"
                                    placeholder="Leave blank for never"
                                    allowNumbersOnly
                                    maxLength={AMOUNT_DIGITS}
                                />
                                <TextInput
                                    name="autoApproveBelow"
                                    label="Auto-approve below (₹)"
                                    type="text"
                                    placeholder="Leave blank for none"
                                    allowNumbersOnly
                                    maxLength={AMOUNT_DIGITS}
                                />
                            </div>
                            <Alert
                                type="info"
                                showIcon
                                message={
                                    policy
                                        ? `Merchant categories: ${merchantCategorySummary(policy)}. Category rules are managed in the CTRLPay app.`
                                        : 'New policies allow every merchant category. Category rules are managed in the CTRLPay app.'
                                }
                            />
                            {isDraft && (
                                <Text className="mt-3 block text-xs text-textGreyLight">
                                    A submitted policy can be given to users and cannot go back to
                                    draft.
                                </Text>
                            )}
                        </Form>
                    </DrawerModal>
                );
            }}
        </Formik>
    );
};

export default PolicyDrawer;
