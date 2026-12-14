import { useState } from 'react';

import { RocketOutlined } from '@ant-design/icons';
import { Alert, Button, Checkbox, Collapse, Descriptions, Flex, Input, Typography } from 'antd';

import { RuleEngineConfig, RuleEngineDetail } from '../../../types/postpaid/ruleEngines';
import PublishChecklist, { ChecklistItem } from '../common/PublishChecklist';
import SectionCard from '../common/SectionCard';

type RuleEnginePublishPanelProps = {
    detail: RuleEngineDetail;
    pendingApprovalId: string | null;
    isDirty?: boolean;
    isPublishing: boolean;
    onPublish: (makeDefault: boolean) => Promise<boolean>;
};

export const engineChecklist = (
    config: RuleEngineConfig | null,
    isDirty = false
): ChecklistItem[] => {
    const items = config?.scorecard ?? [];
    const active = items.filter(item => item.active);
    const tiers = config?.tiers ?? [];
    return [
        {
            key: 'draft',
            label: 'Draft saved',
            ok: config !== null && !isDirty,
            hint: config === null ? 'Save a draft first.' : 'Save your unsaved edits first.',
            hard: true,
        },
        {
            key: 'items',
            label: 'At least one active scorecard item',
            ok: active.length > 0,
            hint: 'Switch an item on under Scorecard.',
            hard: true,
        },
        {
            key: 'linked',
            label: 'Every item scores a form field',
            ok: items.length > 0 && items.every(item => Boolean(item.fieldKey)),
            hint: 'Pick the field for every item.',
            hard: true,
        },
        {
            key: 'tiers',
            label: 'Tiers start at a minimum score of 0',
            ok: tiers.some(tier => tier.minScore === 0),
            hint: 'Add a tier with minimum score 0.',
            hard: true,
        },
        {
            key: 'guardrails',
            label: 'Guardrails keep the limit between a floor and a ceiling',
            ok: !!config && config.guardrails.maxLimit >= config.guardrails.minLimit,
            hint: 'Set the minimum and maximum limits.',
            hard: true,
        },
    ];
};

export const blockedByChecklist = (items: ChecklistItem[]) =>
    items.some(item => item.hard && !item.ok);

const RuleEnginePublishPanel = ({
    detail,
    pendingApprovalId,
    isDirty = false,
    isPublishing,
    onPublish,
}: RuleEnginePublishPanelProps) => {
    const [makeDefault, setMakeDefault] = useState(detail.isDefault);
    const isLocked = pendingApprovalId !== null;
    const hasDraft = detail.draftConfig !== null;
    const checklist = engineChecklist(detail.draftConfig, isDirty);
    const blocked = blockedByChecklist(checklist);

    return (
        <SectionCard
            title="Publish"
            icon={<RocketOutlined />}
            subtitle={`Publishing sends the saved draft to Approvals. Once another admin approves, the draft becomes version ${detail.version + 1} and is used for new assessments.`}
        >
            <Flex vertical gap={16}>
                <Descriptions bordered size="small" column={1} className="rounded-xl">
                    <Descriptions.Item label="Current version">
                        {detail.version === 0 ? 'Not published yet' : `v${detail.version}`}
                    </Descriptions.Item>
                    <Descriptions.Item label="Next version">
                        v{detail.version + 1}
                    </Descriptions.Item>
                    <Descriptions.Item label="Default engine">
                        {detail.isDefault ? 'Yes' : 'No'}
                    </Descriptions.Item>
                </Descriptions>
                <PublishChecklist title="Ready to publish?" items={checklist} />
                {!hasDraft && (
                    <Alert
                        type="info"
                        showIcon
                        className="rounded-xl"
                        message="Save a draft before publishing."
                    />
                )}
                <Checkbox
                    checked={makeDefault}
                    disabled={isLocked || detail.isDefault}
                    onChange={event => setMakeDefault(event.target.checked)}
                >
                    <Typography.Text className="text-sm">
                        Make this the default engine for new applications
                        {detail.isDefault ? ' (already the default)' : ''}
                    </Typography.Text>
                </Checkbox>
                <Flex justify="end">
                    <Button
                        type="primary"
                        loading={isPublishing}
                        disabled={isLocked || blocked}
                        onClick={() => onPublish(makeDefault)}
                    >
                        Send for approval
                    </Button>
                </Flex>
                <Collapse
                    className="rounded-xl"
                    items={[
                        {
                            key: 'json',
                            label: 'Draft configuration as JSON',
                            children: (
                                <Input.TextArea
                                    readOnly
                                    autoSize={{ minRows: 6, maxRows: 24 }}
                                    className="font-mono text-xs"
                                    value={JSON.stringify(
                                        detail.draftConfig ?? detail.config ?? {},
                                        null,
                                        2
                                    )}
                                />
                            ),
                        },
                    ]}
                />
            </Flex>
        </SectionCard>
    );
};

export default RuleEnginePublishPanel;
