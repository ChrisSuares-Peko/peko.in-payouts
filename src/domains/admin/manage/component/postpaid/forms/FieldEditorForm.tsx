import { Alert, Button, Col, Flex, Form, Row, Switch, Typography } from 'antd';
import { Formik } from 'formik';
import { Link } from 'react-router-dom';

import SelectInput from '@components/atomic/inputs/SelectInput';
import SwitchInput from '@components/atomic/inputs/SwitchInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { FormDefinition, FormFieldDefinition } from '@components/molecular/postpaidForm/types';

import FieldAdvancedFields from './FieldAdvancedFields';
import FieldOptionsRows from './FieldOptionsRows';
import { ruleEngineDetailPath } from './statusMeta';
import { fieldEditorSchema } from '../../../schema/postpaid/postpaidFormSchema';
import { FieldEditorValues, FormFieldUsageEngine } from '../../../types/postpaid/forms';
import {
    EMPTY_FIELD_EDITOR,
    FIELD_TYPE_OPTIONS,
    OPTION_FIELD_TYPES,
    toFieldDefinition,
    toFieldEditorValues,
} from '../../../utils/postpaid/formBuilder';
import { keyFromLabel } from '../../../utils/postpaid/ruleEngineForm';

type FieldEditorFormProps = {
    field: FormFieldDefinition | null;
    sectionKey: string;
    definition: FormDefinition;
    usedBy: FormFieldUsageEngine[];
    onCancel: () => void;
    onSave: (field: FormFieldDefinition) => void;
};

const FieldEditorForm = ({
    field,
    sectionKey,
    definition,
    usedBy,
    onCancel,
    onSave,
}: FieldEditorFormProps) => {
    const initialValues: FieldEditorValues = field
        ? toFieldEditorValues(field)
        : { ...EMPTY_FIELD_EDITOR, section: sectionKey };
    const takenKeys = definition.fields.map(item => item.key).filter(key => key !== field?.key);

    return (
        <Formik
            initialValues={initialValues}
            validationSchema={fieldEditorSchema}
            enableReinitialize
            onSubmit={values => onSave(toFieldDefinition(values))}
        >
            {formik => (
                <Form component={false} layout="vertical">
                    <Flex
                        vertical
                        gap={8}
                        className="rounded-xl border border-borderPrimaryLight bg-bgIconCard/40 p-4"
                    >
                        <Row gutter={[12, 0]}>
                            <Col xs={24} md={14}>
                                <TextInput
                                    name="label"
                                    type="text"
                                    label="Question"
                                    placeholder="Registered company name"
                                    isRequired
                                    maxLength={500}
                                    handleChange={value => {
                                        if (!field && !formik.touched.key) {
                                            formik.setFieldValue(
                                                'key',
                                                keyFromLabel(value, takenKeys)
                                            );
                                        }
                                    }}
                                />
                            </Col>
                            <Col xs={24} md={10}>
                                <SelectInput
                                    name="type"
                                    label="Answer type"
                                    placeholder="Pick a type"
                                    options={FIELD_TYPE_OPTIONS}
                                    isRequired
                                />
                            </Col>
                        </Row>
                        {OPTION_FIELD_TYPES.includes(formik.values.type) && (
                            <FieldOptionsRows rows={formik.values.options} />
                        )}
                        <Row gutter={[12, 0]}>
                            <Col xs={12} md={6}>
                                <SwitchInput name="required" label="Required" />
                            </Col>
                            <Col xs={12} md={6}>
                                <Flex align="center" justify="space-between" className="mb-6">
                                    <Typography.Text>Full width</Typography.Text>
                                    <Switch
                                        checked={formik.values.span === '2'}
                                        aria-label="Full width"
                                        onChange={checked =>
                                            formik.setFieldValue('span', checked ? '2' : '1')
                                        }
                                    />
                                </Flex>
                            </Col>
                        </Row>
                        {usedBy.length > 0 && (
                            <Alert
                                type="warning"
                                showIcon
                                className="rounded-xl"
                                message={`The ${usedBy.map(engine => engine.name).join(', ')} rule engine scores this answer`}
                                description="Renaming or removing options changes how corporates are scored. Check the scorecard after you save."
                                action={
                                    <Link
                                        to={ruleEngineDetailPath(usedBy[0].id)}
                                        className="whitespace-nowrap text-sm font-medium text-brandColor"
                                    >
                                        Open scorecard
                                    </Link>
                                }
                            />
                        )}
                        <FieldAdvancedFields values={formik.values} definition={definition} />
                        <Flex justify="end" gap={8}>
                            <Button onClick={onCancel}>Cancel</Button>
                            <Button type="primary" onClick={() => formik.submitForm()}>
                                {field ? 'Done' : 'Add question'}
                            </Button>
                        </Flex>
                    </Flex>
                </Form>
            )}
        </Formik>
    );
};

export default FieldEditorForm;
