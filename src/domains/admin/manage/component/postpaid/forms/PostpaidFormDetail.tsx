import { useMemo, useState } from 'react';

import { Button, Col, Flex, Form, Modal, Result, Row, Skeleton } from 'antd';
import { Formik, FormikErrors } from 'formik';
import { useNavigate, useParams } from 'react-router-dom';

import { FormDefinition } from '@components/molecular/postpaidForm/types';
import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';

import DocumentsEditor from './DocumentsEditor';
import { FORM_SECTION_ICONS } from './fieldTypeMeta';
import FormHeader from './FormHeader';
import FormPreview from './FormPreview';
import FormPublishPanel from './FormPublishPanel';
import QuestionsEditor from './QuestionsEditor';
import ReviewGroupsEditor from './ReviewGroupsEditor';
import { FORM_EDITOR_SECTIONS, FORM_SECTIONS, FormSection, formsListPath } from './statusMeta';
import UploadRulesEditor from './UploadRulesEditor';
import { useActiveFormDefinition } from '../../../hooks/postpaid/useApprovalSources';
import useFormMutations from '../../../hooks/postpaid/useFormMutations';
import useFormUsage from '../../../hooks/postpaid/useFormUsage';
import usePostpaidForm from '../../../hooks/postpaid/usePostpaidForm';
import postpaidFormSchema from '../../../schema/postpaid/postpaidFormSchema';
import { formDiff } from '../../../utils/postpaid/approvalDiff';
import { definitionOf } from '../../../utils/postpaid/formBuilder';
import EditorSaveFooter from '../common/EditorSaveFooter';
import EditorSectionMenu from '../common/EditorSectionMenu';

const normalise = (values: FormDefinition): FormDefinition => ({
    ...values,
    layout: {
        ...values.layout,
        uploadRules: {
            ...values.layout.uploadRules,
            maxSizeMb: Number(values.layout.uploadRules.maxSizeMb),
        },
    },
});

const invalidSectionsOf = (errors: FormikErrors<FormDefinition>, submitCount: number) => {
    if (submitCount === 0) return [];
    const layout = (errors.layout ?? {}) as FormikErrors<FormDefinition['layout']>;
    const invalid: FormSection[] = [];
    if (layout.sections || errors.fields) invalid.push('questions');
    if (errors.requiredDocuments) invalid.push('documents');
    if (layout.reviewGroups || layout.uploadRules) invalid.push('review');
    return invalid;
};

const labelOf = (section: FormSection) =>
    FORM_SECTIONS.find(item => item.key === section)?.label ?? section;

const menuItems = (values: FormDefinition) => {
    const counts: Partial<Record<FormSection, number>> = {
        questions: values.fields.length,
        documents: values.requiredDocuments.length,
    };
    return FORM_SECTIONS.map(item => ({
        ...item,
        icon: FORM_SECTION_ICONS[item.key],
        count: counts[item.key],
    }));
};

const PostpaidFormDetail = () => {
    const { id = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { detail, pendingApprovalId, isLoading, loadFailed, refetch } = usePostpaidForm(
        id || null
    );
    const mutations = useFormMutations();
    const usage = useFormUsage(detail?.id ?? null);
    const active = useActiveFormDefinition(Boolean(detail && detail.status === 'draft'));
    const [section, setSection] = useState<FormSection>('questions');
    const [previewOpen, setPreviewOpen] = useState(false);
    const initialValues = useMemo(() => (detail ? definitionOf(detail) : null), [detail]);

    if (isLoading && !detail) return <Skeleton active paragraph={{ rows: 8 }} />;
    if (loadFailed || !detail || !initialValues) {
        return (
            <Result
                status="warning"
                title="This form could not be loaded"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(formsListPath())}>Back to list</Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }

    const isLocked = pendingApprovalId !== null || detail.status !== 'draft';

    return (
        <Formik
            initialValues={initialValues}
            validationSchema={postpaidFormSchema}
            enableReinitialize
            onSubmit={async values => {
                const saved = await mutations.saveDefinition(detail.id, normalise(values));
                if (saved) refetch();
            }}
        >
            {({ handleSubmit, dirty, errors, submitCount, values }) => {
                const invalid = invalidSectionsOf(errors, submitCount);
                const changes = active.isLoading ? null : formDiff(active.definition, values);
                return (
                    <Form component={false} layout="vertical">
                        <Flex vertical gap={16}>
                            <FormHeader
                                detail={detail}
                                values={values}
                                pendingApprovalId={pendingApprovalId}
                                changes={changes}
                                dirty={dirty}
                                isSaving={mutations.isSaving}
                                onPreview={() => setPreviewOpen(true)}
                                onSave={() => handleSubmit()}
                                onPublish={() => setSection('publish')}
                            />
                            <Row gutter={[16, 16]}>
                                <Col xs={24} xl={4}>
                                    <EditorSectionMenu
                                        items={menuItems(values)}
                                        active={section}
                                        invalid={invalid}
                                        dirty={dirty}
                                        onChange={setSection}
                                    />
                                </Col>
                                <Col xs={24} xl={12}>
                                    <Flex
                                        vertical
                                        gap={16}
                                        className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6"
                                    >
                                        {section === 'questions' && (
                                            <QuestionsEditor usage={usage} isDisabled={isLocked} />
                                        )}
                                        {section === 'documents' && (
                                            <DocumentsEditor isDisabled={isLocked} />
                                        )}
                                        {section === 'review' && (
                                            <>
                                                <ReviewGroupsEditor isDisabled={isLocked} />
                                                <UploadRulesEditor isDisabled={isLocked} />
                                            </>
                                        )}
                                        {section === 'publish' && (
                                            <FormPublishPanel
                                                detail={detail}
                                                pendingApprovalId={pendingApprovalId}
                                                isDirty={dirty}
                                                isPublishing={mutations.isPublishing}
                                                onPublish={async () => {
                                                    const sent = await mutations.publish(detail.id);
                                                    if (sent) refetch();
                                                    return sent;
                                                }}
                                            />
                                        )}
                                        {FORM_EDITOR_SECTIONS.includes(section) && (
                                            <EditorSaveFooter
                                                invalidLabels={invalid.map(labelOf)}
                                                dirty={dirty}
                                                isSaving={mutations.isSaving}
                                                isLocked={isLocked}
                                                onSave={() => handleSubmit()}
                                            />
                                        )}
                                    </Flex>
                                </Col>
                                <Col xs={24} xl={8}>
                                    <FormPreview compact />
                                </Col>
                            </Row>
                            <Modal
                                centered
                                styles={MODAL_BODY_STYLES}
                                open={previewOpen}
                                onCancel={() => setPreviewOpen(false)}
                                footer={null}
                                width={960}
                                destroyOnHidden
                                title="Preview full form"
                            >
                                <FormPreview />
                            </Modal>
                        </Flex>
                    </Form>
                );
            }}
        </Formik>
    );
};

export default PostpaidFormDetail;
