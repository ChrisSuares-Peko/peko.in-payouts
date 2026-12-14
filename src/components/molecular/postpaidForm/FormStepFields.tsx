import { Col, Row, Typography } from 'antd';
import { useFormikContext } from 'formik';

import FormFieldInput from './FormFieldInput';
import { isFieldVisible, sectionsForStep } from './formHelpers';
import { FormDefinition, FormStep, FormValues } from './types';
import SectionCard from '../postpaidUi/SectionCard';

type FormStepFieldsProps = {
    definition: FormDefinition;
    step: FormStep;
    isDisabled?: boolean;
};

const FormStepFields = ({ definition, step, isDisabled = false }: FormStepFieldsProps) => {
    const { values } = useFormikContext<FormValues>();

    return (
        <>
            {sectionsForStep(definition, step).map(section => {
                const fields = definition.fields.filter(
                    field => field.section === section.key && isFieldVisible(field, values)
                );
                return (
                    <SectionCard key={section.key} title={section.title} gap={0}>
                        {section.description && (
                            <Typography.Text className="mb-4 block text-sm leading-[22px] text-inkMuted">
                                {section.description}
                            </Typography.Text>
                        )}
                        <Row gutter={[24, 0]}>
                            {fields.map(field => (
                                <Col key={field.key} xs={24} md={field.span === 2 ? 24 : 12}>
                                    <FormFieldInput field={field} isDisabled={isDisabled} />
                                </Col>
                            ))}
                        </Row>
                    </SectionCard>
                );
            })}
        </>
    );
};

export default FormStepFields;
