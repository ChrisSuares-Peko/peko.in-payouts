import { Button, Form, Modal, Typography } from 'antd';
import { Formik } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import {
    MODAL_CLOSE_ICON,
    ROUNDED_MODAL_CLASSNAMES,
} from '@domains/dashboard/corporateCards/components/common/modalProps';

import PolicyPreview from './PolicyPreview';
import { EditUserValues, editUserSchema } from '../../schema/editUserSchema';
import { PERSON_NAME_MAX_LENGTH } from '../../schema/inviteUserSchema';
import { ExpensePolicy, MemberChanges, TeamMember } from '../../types/team';
import IssuedByMswipe from '../common/IssuedByMswipe';

const { Title, Text } = Typography;

interface EditUserModalProps {
    member: TeamMember | null;
    policies: ExpensePolicy[];
    onClose: () => void;
    onSubmit: (changes: MemberChanges) => Promise<boolean>;
}

const changedFields = (member: TeamMember, values: EditUserValues): MemberChanges => {
    const name = values.name.trim();
    return {
        email: member.email,
        ...(name !== member.name ? { name } : {}),
        ...(values.mobile !== (member.mobile ?? '') ? { mobile: values.mobile } : {}),
        ...(values.policyId && values.policyId !== member.policyId
            ? { policyId: values.policyId }
            : {}),
    };
};

const EditUserModal = ({ member, policies, onClose, onSubmit }: EditUserModalProps) => (
    <Modal
        open={member !== null}
        onCancel={onClose}
        footer={null}
        centered
        width={520}
        destroyOnHidden
        classNames={ROUNDED_MODAL_CLASSNAMES}
        closeIcon={MODAL_CLOSE_ICON}
    >
        {member && (
            <Formik<EditUserValues>
                initialValues={{
                    name: member.name,
                    mobile: member.mobile ?? '',
                    policyId: policies.some(policy => policy.id === member.policyId)
                        ? (member.policyId ?? undefined)
                        : undefined,
                }}
                validationSchema={editUserSchema}
                validateOnMount
                onSubmit={async values => {
                    const saved = await onSubmit(changedFields(member, values));
                    if (saved) onClose();
                }}
            >
                {({ submitForm, isValid, isSubmitting, values }) => (
                    <Form layout="vertical" onFinish={submitForm} className="flex flex-col">
                        <div className="mb-5 flex flex-col gap-2">
                            <Title level={4} className="!mb-0 !text-textHeadings">
                                Edit {member.name || member.email}
                            </Title>
                            <Text className="text-sm text-textBody">
                                {member.email}. A new policy applies from their next payment; spends
                                already made this month still count towards it.
                            </Text>
                        </div>
                        <TextInput
                            name="name"
                            label="Full name"
                            isRequired
                            type="text"
                            placeholder="Enter the full name"
                            allowAlphabetsAndSpecialCharacters={[' ', '.', "'", '-']}
                            maxLength={PERSON_NAME_MAX_LENGTH}
                        />
                        <TextInput
                            name="mobile"
                            label="Mobile number"
                            isRequired
                            type="text"
                            placeholder="10-digit mobile number"
                            addonBefore="+91"
                            allowNumbersOnly
                            maxLength={10}
                        />
                        <SelectInput
                            name="policyId"
                            label="Expense policy"
                            isRequired
                            placeholder="Select a policy"
                            options={policies.map(policy => ({
                                label: policy.name,
                                value: policy.id,
                            }))}
                            showSearch
                            optionFilterProp="children"
                        />
                        <PolicyPreview
                            policy={policies.find(policy => policy.id === values.policyId)}
                        />
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                                disabled={
                                    !isValid ||
                                    Object.keys(changedFields(member, values)).length === 1
                                }
                                loading={isSubmitting}
                                className="font-medium"
                            >
                                Save changes
                            </Button>
                        </div>
                        <IssuedByMswipe />
                    </Form>
                )}
            </Formik>
        )}
    </Modal>
);

export default EditUserModal;
