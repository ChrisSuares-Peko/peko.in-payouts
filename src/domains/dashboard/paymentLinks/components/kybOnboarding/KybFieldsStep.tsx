import { useMemo } from 'react';

import { ArrowRightOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Form, Row, Typography } from 'antd';
import { Formik } from 'formik';

import KybField from './KybField';
import { kybFieldsSchema } from '../../schema/kybSchema';
import type { KybFieldValues, KybFormStep } from '../../types/kybTypes';
import { scrollToFirstError, stepFields } from '../../utils/kyb';

interface KybFieldsStepProps {
    step: KybFormStep;
    initialValues: KybFieldValues;
    saving: boolean;
    onBack: (values: KybFieldValues) => void;
    onSubmit: (values: KybFieldValues) => Promise<unknown> | void;
}

const KybFieldsStep = ({ step, initialValues, saving, onBack, onSubmit }: KybFieldsStepProps) => {
    const schema = useMemo(() => kybFieldsSchema(stepFields(step)), [step]);

    return (
        <Formik<KybFieldValues>
            initialValues={initialValues}
            validationSchema={schema}
            onSubmit={onSubmit}
        >
            {({ submitForm, values }) => (
                <Form
                    layout="vertical"
                    className="mt-2"
                    onFinish={async () => {
                        await submitForm();
                        scrollToFirstError();
                    }}
                >
                    <Flex vertical gap={18}>
                        {step.groups.map(group => (
                            <Flex vertical gap={4} key={group.title ?? step.key}>
                                {group.title && (
                                    <Typography.Text className="text-[13px] font-semibold text-[#1F2A44]">
                                        {group.title}
                                    </Typography.Text>
                                )}
                                <Row gutter={[20, 0]}>
                                    {group.fields.map(field => (
                                        <Col
                                            key={field.name}
                                            xs={24}
                                            lg={field.fullWidth ? 24 : 12}
                                        >
                                            <KybField field={field} disabled={saving} />
                                        </Col>
                                    ))}
                                </Row>
                            </Flex>
                        ))}
                    </Flex>
                    <Flex justify="end" gap={12} className="mt-2">
                        <Button
                            onClick={() => onBack(values)}
                            disabled={saving}
                            className="!h-10 !border-brandColor !px-6 !text-brandColor"
                        >
                            Back
                        </Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={saving}
                            className="!h-10 !border-0 !bg-brandColor !px-6 font-semibold hover:!bg-brandColor/90"
                        >
                            Continue <ArrowRightOutlined />
                        </Button>
                    </Flex>
                </Form>
            )}
        </Formik>
    );
};

export default KybFieldsStep;
