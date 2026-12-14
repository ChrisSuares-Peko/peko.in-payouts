import { Alert, Button, Form, Typography } from 'antd';
import { Formik } from 'formik';

import DrawerModal from '@components/atomic/DrawerModal';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import PolicyPreview from './PolicyPreview';
import {
    EMAIL_MAX_LENGTH,
    InviteUserValues,
    PERSON_NAME_MAX_LENGTH,
    inviteUserSchema,
} from '../../schema/inviteUserSchema';
import { ExpensePolicy, InvitePayload } from '../../types/team';
import { DEFAULT_INVITE_EXPIRY_DAYS, INVITE_EXPIRY_DAYS } from '../../utils/constants';
import { countLabel } from '../../utils/format';
import IssuedByMswipe from '../common/IssuedByMswipe';

const { Text } = Typography;

const INITIAL_VALUES: InviteUserValues = {
    name: '',
    email: '',
    mobile: '',
    policyId: undefined,
    expiresInDays: DEFAULT_INVITE_EXPIRY_DAYS,
};

const EXPIRY_OPTIONS = INVITE_EXPIRY_DAYS.map(days => ({
    label: countLabel(days, 'day'),
    value: days,
}));

interface InviteUserDrawerProps {
    open: boolean;
    policies: ExpensePolicy[];
    onClose: () => void;
    onSubmit: (invite: InvitePayload) => Promise<boolean>;
}

const InviteUserDrawer = ({ open, policies, onClose, onSubmit }: InviteUserDrawerProps) => (
    <Formik<InviteUserValues>
        initialValues={INITIAL_VALUES}
        validationSchema={inviteUserSchema}
        validateOnMount
        onSubmit={async (values, { resetForm }) => {
            const invited = await onSubmit({
                name: values.name.trim(),
                email: values.email.trim().toLowerCase(),
                mobile: values.mobile,
                policyId: values.policyId ?? '',
                expiresInDays: values.expiresInDays,
            });
            if (invited) {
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

            return (
                <DrawerModal
                    open={open}
                    handleCancel={handleClose}
                    modalTitle="Invite a user"
                    closeIcon
                    footer={
                        <div className="flex flex-col gap-2 py-2">
                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    danger
                                    onClick={handleClose}
                                    disabled={isSubmitting}
                                    className="font-medium"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="primary"
                                    onClick={submitForm}
                                    disabled={!isValid}
                                    loading={isSubmitting}
                                    className="font-medium"
                                >
                                    Send invite
                                </Button>
                            </div>
                            <IssuedByMswipe />
                        </div>
                    }
                >
                    <Form layout="vertical" onFinish={submitForm}>
                        <div className="mb-5">
                            <Text className="text-sm text-textBody">
                                Enter the employee&apos;s details, then pick the expense policy that
                                sets what they can spend.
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
                            name="email"
                            label="Work email"
                            isRequired
                            type="text"
                            placeholder="name@company.com"
                            allowEmailsOnly
                            maxLength={EMAIL_MAX_LENGTH}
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
                        <SelectInput
                            name="expiresInDays"
                            label="Invite stays open for"
                            isRequired
                            placeholder="Select the days"
                            options={EXPIRY_OPTIONS}
                        />
                        <Alert
                            type="info"
                            showIcon
                            message="The user gets an email with the app link. They sign up and bind their phone in the CTRLPay app, then pay within this policy."
                        />
                    </Form>
                </DrawerModal>
            );
        }}
    </Formik>
);

export default InviteUserDrawer;
