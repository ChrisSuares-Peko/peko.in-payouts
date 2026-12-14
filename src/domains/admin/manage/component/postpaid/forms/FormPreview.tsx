import { useState } from 'react';

import { Flex, Tag, Typography } from 'antd';
import { useFormikContext } from 'formik';

import FormRenderer from '@components/molecular/postpaidForm/FormRenderer';
import { FORM_STEPS, FormDefinition, FormStep } from '@components/molecular/postpaidForm/types';
import { StatusTag } from '@components/molecular/statusTag';

import ReviewCard from '../applications/ReviewCard';

export const PREVIEW_STEP_LABELS: Record<FormStep, string> = {
    business: 'Business details',
    documents: 'Documents',
    signatory: 'Signatory',
    review: 'Review',
};

type FormPreviewProps = {
    compact?: boolean;
};

const noFooter = () => null;

const FormPreview = ({ compact = false }: FormPreviewProps) => {
    const { values } = useFormikContext<FormDefinition>();
    const [step, setStep] = useState<FormStep>('business');

    return (
        <ReviewCard
            title="As corporates see it"
            extra={<StatusTag tone="info" label="Live preview" />}
            className={compact ? 'xl:sticky xl:top-4' : ''}
        >
            <Flex gap={6} wrap>
                {FORM_STEPS.map(item => (
                    <Tag.CheckableTag
                        key={item.key}
                        checked={step === item.key}
                        onChange={() => setStep(item.key)}
                        className={`!m-0 !rounded-full !px-2.5 !text-xs !leading-6 ${
                            step === item.key ? '' : '!bg-bgLightGray !text-textBody'
                        }`}
                    >
                        {PREVIEW_STEP_LABELS[item.key]}
                    </Tag.CheckableTag>
                ))}
            </Flex>
            <Flex vertical className={compact ? 'max-h-[70vh] overflow-y-auto' : ''}>
                <FormRenderer
                    key={step}
                    definition={values}
                    step={step}
                    {...(compact ? { footer: noFooter } : {})}
                />
            </Flex>
            <Typography.Text className="text-xs text-muted">
                Updates as you edit. Uploads are off in the preview.
            </Typography.Text>
        </ReviewCard>
    );
};

export default FormPreview;
