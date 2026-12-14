import { Flex, Form, Typography } from 'antd';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import TextInput from '@components/atomic/inputs/TextInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import { createRuleEngineSchema } from '../../../schema/postpaid/postpaidRuleEngineSchema';

type CreateValues = { name: string; category: string; fromTemplate: boolean };

type RuleEngineCreateModalProps = {
    open: boolean;
    isCreating: boolean;
    onCancel: () => void;
    onCreate: (values: CreateValues) => Promise<void> | void;
};

const initialValues: CreateValues = { name: '', category: '', fromTemplate: true };

const RuleEngineCreateModal = ({
    open,
    isCreating,
    onCancel,
    onCreate,
}: RuleEngineCreateModalProps) => (
    <CustomModalWithForm
        open={open}
        modalTitle="New rule engine"
        initialValues={initialValues}
        validationSchema={createRuleEngineSchema}
        handleCancel={onCancel}
        handleFormSubmit={values => onCreate(values as CreateValues)}
        isLoading={isCreating}
        firstBtnTxt="Create draft"
    >
        <Form layout="vertical">
            <Flex vertical gap={4}>
                <TextInput
                    name="name"
                    type="text"
                    label="Name"
                    placeholder="For example: Default engine"
                    isRequired
                    maxLength={100}
                />
                <TextInput
                    name="category"
                    type="text"
                    label="Category"
                    placeholder="Optional, for example: travel"
                    maxLength={50}
                />
                <CheckboxInput name="fromTemplate">
                    <Typography.Text className="text-sm">
                        Start from the default template (scorecard, tiers, rules and guardrails from
                        the Postpaid design)
                    </Typography.Text>
                </CheckboxInput>
            </Flex>
        </Form>
    </CustomModalWithForm>
);

export default RuleEngineCreateModal;
