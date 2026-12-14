import { useMemo, useState } from 'react';

import { Button, Col, Flex, Form, Result, Row, Skeleton } from 'antd';
import { Formik } from 'formik';
import { useNavigate, useParams } from 'react-router-dom';

import RuleEngineEditorBody, { invalidSectionsOf } from './RuleEngineEditorBody';
import RuleEngineHeader from './RuleEngineHeader';
import RuleEnginePublishPanel from './RuleEnginePublishPanel';
import RuleEngineSectionMenu from './RuleEngineSectionMenu';
import { ruleEnginesListPath } from './statusMeta';
import TryItPanel from './TryItPanel';
import useLinkableFields from '../../../hooks/postpaid/useLinkableFields';
import usePostpaidRuleEngine from '../../../hooks/postpaid/usePostpaidRuleEngine';
import useRuleEngineMutations from '../../../hooks/postpaid/useRuleEngineMutations';
import postpaidRuleEngineSchema from '../../../schema/postpaid/postpaidRuleEngineSchema';
import { RuleEngineSection } from '../../../types/postpaid/ruleEngines';
import {
    emptyRuleEngineFormValues,
    toRuleEngineFormValues,
} from '../../../utils/postpaid/ruleEngineForm';

const PostpaidRuleEngineDetail = () => {
    const { id = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { detail, pendingApprovalId, isLoading, loadFailed, refetch } = usePostpaidRuleEngine(
        id || null
    );
    const linkable = useLinkableFields();
    const mutations = useRuleEngineMutations();
    const [section, setSection] = useState<RuleEngineSection>('scorecard');
    const isLocked = pendingApprovalId !== null;

    const initialValues = useMemo(() => {
        const config = detail ? (detail.draftConfig ?? detail.config) : null;
        return config ? toRuleEngineFormValues(config) : emptyRuleEngineFormValues();
    }, [detail]);

    if (isLoading && !detail) return <Skeleton active paragraph={{ rows: 8 }} />;
    if (loadFailed || !detail) {
        return (
            <Result
                status="warning"
                title="This rule engine could not be loaded"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(ruleEnginesListPath())}>
                            Back to list
                        </Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }

    return (
        <Formik
            initialValues={initialValues}
            validationSchema={postpaidRuleEngineSchema}
            enableReinitialize
            onSubmit={async values => {
                const saved = await mutations.saveDraft(detail.id, values);
                if (saved) refetch();
            }}
        >
            {({ dirty, errors, submitCount, submitForm }) => (
                <Form component={false} layout="vertical">
                    <Flex vertical gap={16}>
                        <RuleEngineHeader
                            detail={detail}
                            pendingApprovalId={pendingApprovalId}
                            form={linkable.form}
                            dirty={dirty}
                            isSaving={mutations.isSaving}
                            onSave={() => submitForm()}
                            onPublish={() => setSection('publish')}
                        />
                        <Row gutter={[16, 16]}>
                            <Col xs={24} xl={5}>
                                <RuleEngineSectionMenu
                                    active={section}
                                    invalid={invalidSectionsOf(errors, submitCount)}
                                    dirty={dirty}
                                    config={detail.draftConfig ?? detail.config}
                                    onChange={setSection}
                                />
                            </Col>
                            <Col xs={24} xl={12}>
                                <Flex
                                    vertical
                                    gap={16}
                                    className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6"
                                >
                                    {section === 'publish' ? (
                                        <RuleEnginePublishPanel
                                            detail={detail}
                                            pendingApprovalId={pendingApprovalId}
                                            isDirty={dirty}
                                            isPublishing={mutations.isPublishing}
                                            onPublish={async makeDefault => {
                                                const sent = await mutations.publish(
                                                    detail.id,
                                                    makeDefault
                                                );
                                                if (sent) refetch();
                                                return sent;
                                            }}
                                        />
                                    ) : (
                                        <RuleEngineEditorBody
                                            section={section}
                                            fields={linkable.fields}
                                            isLocked={isLocked}
                                            isSaving={mutations.isSaving}
                                        />
                                    )}
                                </Flex>
                            </Col>
                            <Col xs={24} xl={7}>
                                <TryItPanel
                                    detail={detail}
                                    fields={linkable.fields}
                                    hasUnsavedChanges={dirty}
                                    isTesting={mutations.isTesting}
                                    onRun={(answers, source) =>
                                        mutations.runTest(detail.id, answers, source)
                                    }
                                />
                            </Col>
                        </Row>
                    </Flex>
                </Form>
            )}
        </Formik>
    );
};

export default PostpaidRuleEngineDetail;
