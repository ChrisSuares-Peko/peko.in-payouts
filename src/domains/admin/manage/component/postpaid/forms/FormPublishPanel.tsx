import { RocketOutlined } from '@ant-design/icons';
import { Alert, Button, Collapse, Descriptions, Flex, Input, Typography } from 'antd';

import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { OnboardingFormDetail } from '../../../types/postpaid/forms';
import { definitionOf, summarizeDefinition } from '../../../utils/postpaid/formBuilder';
import PublishChecklist, { ChecklistItem } from '../common/PublishChecklist';
import SectionCard from '../common/SectionCard';

type FormPublishPanelProps = {
    detail: OnboardingFormDetail;
    pendingApprovalId: string | null;
    isDirty: boolean;
    isPublishing: boolean;
    onPublish: () => Promise<boolean>;
};

export const formChecklist = (definition: FormDefinition, isDirty: boolean): ChecklistItem[] => {
    const sectionKeys = new Set(definition.layout.sections.map(section => section.key));
    const orphans = definition.fields.filter(field => !sectionKeys.has(field.section));
    return [
        {
            key: 'sections',
            label: 'At least one section',
            ok: definition.layout.sections.length > 0,
            hint: 'Add a section under Questions.',
        },
        {
            key: 'fields',
            label: 'At least one question',
            ok: definition.fields.length > 0,
            hint: 'Add a question under Questions.',
        },
        {
            key: 'orphans',
            label: 'Every question sits in an existing section',
            ok: orphans.length === 0,
            hint: orphans.length
                ? `Move ${orphans.map(field => field.label).join(', ')} to a section that exists.`
                : undefined,
        },
        {
            key: 'consent',
            label: 'A consent checkbox the corporate must tick',
            ok: definition.fields.some(field => field.type === 'consent' && field.required),
            hint: 'Add a required consent question so the corporate confirms the terms.',
        },
        {
            key: 'uploads',
            label: 'Upload rules set',
            ok:
                definition.layout.uploadRules.accept.length > 0 &&
                Number(definition.layout.uploadRules.maxSizeMb) > 0,
            hint: 'Set the allowed file types and the size limit under Review and uploads.',
        },
        {
            key: 'saved',
            label: 'Draft saved',
            ok: !isDirty,
            hint: 'Publishing sends the saved draft, not the unsaved edits.',
        },
    ];
};

const FormPublishPanel = ({
    detail,
    pendingApprovalId,
    isDirty,
    isPublishing,
    onPublish,
}: FormPublishPanelProps) => {
    const isLocked = pendingApprovalId !== null || detail.status !== 'draft';
    const definition = definitionOf(detail);
    const checklist = formChecklist(definition, isDirty);

    return (
        <SectionCard
            title="Publish"
            icon={<RocketOutlined />}
            subtitle="Publishing sends the saved draft to Approvals. Once another admin approves, this version becomes the active application form and the form active today is retired."
        >
            <Flex vertical gap={16}>
                <Descriptions bordered size="small" column={1} className="rounded-xl">
                    <Descriptions.Item label="Form">{detail.name}</Descriptions.Item>
                    <Descriptions.Item label="Publishes as">v{detail.version}</Descriptions.Item>
                    <Descriptions.Item label="Contents">
                        {summarizeDefinition(definition)}
                    </Descriptions.Item>
                </Descriptions>
                <PublishChecklist title="Ready to publish?" items={checklist} />
                {isDirty && (
                    <Alert
                        type="info"
                        showIcon
                        className="rounded-xl"
                        message="Save the draft first. Publishing sends the saved draft, not the unsaved edits."
                    />
                )}
                <Flex justify="end">
                    <Button
                        type="primary"
                        loading={isPublishing}
                        disabled={isLocked || isDirty}
                        onClick={() => onPublish()}
                    >
                        Send for approval
                    </Button>
                </Flex>
                <Collapse
                    className="rounded-xl"
                    items={[
                        {
                            key: 'json',
                            label: (
                                <Typography.Text className="text-sm">
                                    Draft definition as JSON
                                </Typography.Text>
                            ),
                            children: (
                                <Input.TextArea
                                    readOnly
                                    autoSize={{ minRows: 6, maxRows: 24 }}
                                    className="font-mono text-xs"
                                    value={JSON.stringify(definition, null, 2)}
                                />
                            ),
                        },
                    ]}
                />
            </Flex>
        </SectionCard>
    );
};

export default FormPublishPanel;
