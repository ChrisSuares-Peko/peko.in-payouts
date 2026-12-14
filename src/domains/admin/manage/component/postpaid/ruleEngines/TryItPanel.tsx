import { useMemo, useState } from 'react';

import { Alert, Button, Flex, Form, Segmented, Typography } from 'antd';
import { Formik } from 'formik';

import FormFieldInput from '@components/molecular/postpaidForm/FormFieldInput';

import TryItResult from './TryItResult';
import {
    LinkableField,
    RuleEngineAnswers,
    RuleEngineDetail,
    RuleEngineTestResult,
    TestSource,
} from '../../../types/postpaid/ruleEngines';
import { emptyAnswersFor, linkedFieldsOf, toAnswers } from '../../../utils/postpaid/ruleEngineForm';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

type TryItPanelProps = {
    detail: RuleEngineDetail;
    fields: LinkableField[];
    hasUnsavedChanges: boolean;
    isTesting: boolean;
    onRun: (
        answers: RuleEngineAnswers,
        source: TestSource
    ) => Promise<RuleEngineTestResult | false>;
};

export const RUN_FAILED =
    'The test could not run. Save the draft, and check that the Postpaid settings exist.';

const TryItPanel = ({ detail, fields, hasUnsavedChanges, isTesting, onRun }: TryItPanelProps) => {
    const [source, setSource] = useState<TestSource>('draft');
    const [result, setResult] = useState<RuleEngineTestResult | null>(null);
    const [failed, setFailed] = useState(false);
    const config = source === 'published' ? detail.config : (detail.draftConfig ?? detail.config);
    const linked = useMemo(() => (config ? linkedFieldsOf(config, fields) : []), [config, fields]);
    const initialValues = useMemo(() => emptyAnswersFor(linked), [linked]);

    return (
        <ReviewCard
            title="Try it"
            subtitle="Answers like a corporate would, scored with this draft."
        >
            <Flex vertical gap={6}>
                <Text className="text-xs font-medium text-muted">Test against</Text>
                <Segmented<TestSource>
                    value={source}
                    onChange={value => {
                        setSource(value);
                        setResult(null);
                        setFailed(false);
                    }}
                    options={[
                        { label: 'This draft', value: 'draft' },
                        {
                            label: detail.version > 0 ? `Live v${detail.version}` : 'Live',
                            value: 'published',
                            disabled: detail.version === 0,
                        },
                    ]}
                />
            </Flex>
            {hasUnsavedChanges && source === 'draft' && (
                <Alert
                    type="info"
                    showIcon
                    className="rounded-xl"
                    message="Save the draft first: the test runs the last saved draft."
                />
            )}
            {linked.length === 0 ? (
                <Text className="text-sm text-muted">
                    Link scorecard items or rules to form fields to test the engine.
                </Text>
            ) : (
                <Formik
                    initialValues={initialValues}
                    enableReinitialize
                    onSubmit={async values => {
                        const outcome = await onRun(toAnswers(values), source);
                        setResult(outcome || null);
                        setFailed(!outcome);
                    }}
                >
                    {({ handleSubmit }) => (
                        <Form layout="vertical">
                            {linked.map(field => (
                                <FormFieldInput
                                    key={field.key}
                                    field={{
                                        key: field.key,
                                        section: field.section,
                                        type: field.type,
                                        label: field.label,
                                        options: field.options,
                                    }}
                                />
                            ))}
                            <Button
                                type="primary"
                                block
                                loading={isTesting}
                                onClick={() => handleSubmit()}
                            >
                                Run test
                            </Button>
                        </Form>
                    )}
                </Formik>
            )}
            {failed && <Alert type="error" showIcon className="rounded-xl" message={RUN_FAILED} />}
            {result && <TryItResult result={result} />}
        </ReviewCard>
    );
};

export default TryItPanel;
