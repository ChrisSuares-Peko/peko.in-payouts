import { Flex, Form, Typography } from 'antd';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import TextInput from '@components/atomic/inputs/TextInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import { createFormSchema } from '../../../schema/postpaid/postpaidFormSchema';

type CreateValues = { name: string; fromTemplate: boolean };

type FormCreateModalProps = {
    open: boolean;
    isCreating: boolean;
    onCancel: () => void;
    onCreate: (values: CreateValues) => Promise<void> | void;
};

const initialValues: CreateValues = { name: '', fromTemplate: true };

const FormCreateModal = ({ open, isCreating, onCancel, onCreate }: FormCreateModalProps) => (
    <CustomModalWithForm
        open={open}
        modalTitle="New onboarding form"
        initialValues={initialValues}
        validationSchema={createFormSchema}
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
                    placeholder="For example: Peko Postpaid application"
                    isRequired
                    maxLength={100}
                />
                <CheckboxInput name="fromTemplate">
                    <Typography.Text className="text-sm">
                        Start from the designed application form (company details, documents,
                        signatory and consents)
                    </Typography.Text>
                </CheckboxInput>
                <Typography.Text className="text-xs text-textGreyLight">
                    A form name can have one draft at a time. Publishing a draft retires the form
                    that is active today.
                </Typography.Text>
            </Flex>
        </Form>
    </CustomModalWithForm>
);

export default FormCreateModal;
