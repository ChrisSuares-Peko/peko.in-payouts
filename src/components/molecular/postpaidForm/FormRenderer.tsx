import { ReactNode } from 'react';

import { Button, Flex, Form } from 'antd';
import { Formik, yupToFormErrors } from 'formik';

import DocumentSlotList from './DocumentSlotList';
import { buildStepSchema, documentsForStep, initialValuesFor } from './formHelpers';
import FormStepFields from './FormStepFields';
import ReviewSummary from './ReviewSummary';
import { DocumentHandlers, FormDefinition, FormStep, FormValues } from './types';

export type FormRendererFooter = (helpers: {
    values: FormValues;
    submit: () => void;
    isDisabled: boolean;
}) => ReactNode;

type FormRendererProps = {
    definition: FormDefinition;
    step: FormStep;
    initialValues?: FormValues;
    isDisabled?: boolean;
    documents?: DocumentHandlers;
    footer?: FormRendererFooter;
    onContinue?: (values: FormValues) => void;
};

const DOCUMENTS_INTRO = (maxSizeMb: number) =>
    `Upload PDF, JPG or PNG files up to ${maxSizeMb} MB each. Our team checks every document before your limit is set.`;

const FormRenderer = ({
    definition,
    step,
    initialValues,
    isDisabled = false,
    documents,
    footer,
    onContinue,
}: FormRendererProps) => {
    const validate = async (values: FormValues) => {
        try {
            await buildStepSchema(definition, step, values).validate(values, { abortEarly: false });
            return {};
        } catch (error) {
            return yupToFormErrors(error);
        }
    };

    return (
        <Formik
            initialValues={initialValues ?? initialValuesFor(definition)}
            enableReinitialize
            validate={validate}
            onSubmit={values => onContinue?.(values)}
        >
            {({ handleSubmit, values }) => (
                <Form layout="vertical">
                    <Flex vertical gap={16}>
                        {(step === 'business' || step === 'signatory') && (
                            <FormStepFields
                                definition={definition}
                                step={step}
                                isDisabled={isDisabled}
                            />
                        )}
                        {(step === 'documents' || step === 'signatory') &&
                            documentsForStep(definition, step).length > 0 && (
                                <DocumentSlotList
                                    documents={documentsForStep(definition, step)}
                                    uploadRules={definition.layout.uploadRules}
                                    title={
                                        step === 'documents'
                                            ? 'Company documents'
                                            : 'Signatory documents'
                                    }
                                    intro={
                                        step === 'documents'
                                            ? DOCUMENTS_INTRO(
                                                  definition.layout.uploadRules.maxSizeMb
                                              )
                                            : undefined
                                    }
                                    handlers={documents}
                                />
                            )}
                        {step === 'review' && (
                            <ReviewSummary
                                definition={definition}
                                documents={documents?.uploaded}
                            />
                        )}
                        {footer ? (
                            footer({ values, submit: () => handleSubmit(), isDisabled })
                        ) : (
                            <Flex justify="end">
                                <Button
                                    type="primary"
                                    disabled={isDisabled}
                                    onClick={() => handleSubmit()}
                                >
                                    {step === 'review' ? 'Submit application' : 'Continue'}
                                </Button>
                            </Flex>
                        )}
                    </Flex>
                </Form>
            )}
        </Formik>
    );
};

export default FormRenderer;
