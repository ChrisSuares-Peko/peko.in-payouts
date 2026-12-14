import {
    ExperimentOutlined,
    SafetyOutlined,
    StarOutlined,
    ThunderboltOutlined,
    TrophyOutlined,
} from '@ant-design/icons';
import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';

import { StatusTag } from '@components/molecular/statusTag';

import { RULE_ENGINE_STATUS_META, ruleEnginesListPath } from './statusMeta';
import { LinkableFieldsResponse, RuleEngineDetail } from '../../../types/postpaid/ruleEngines';
import DetailHeader from '../common/DetailHeader';
import PendingChangeBanner from '../common/PendingChangeBanner';

type RuleEngineHeaderProps = {
    detail: RuleEngineDetail;
    pendingApprovalId: string | null;
    form: LinkableFieldsResponse['form'];
    dirty: boolean;
    isSaving: boolean;
    onSave: () => void;
    onPublish: () => void;
};

export const engineLine = (detail: RuleEngineDetail, form: LinkableFieldsResponse['form']) => {
    const scores = form
        ? `Scores the answers to the form “${form.name}” v${form.version}.`
        : 'No application form yet: publish a form to link fields.';
    const draft =
        detail.version > 0
            ? `You’re editing a draft of v${detail.version + 1}; corporates keep v${detail.version} until it’s approved.`
            : 'Not published yet; corporates can’t be scored with it until the first version is approved.';
    return `${scores} ${draft}`;
};

const RuleEngineHeader = ({
    detail,
    pendingApprovalId,
    form,
    dirty,
    isSaving,
    onSave,
    onPublish,
}: RuleEngineHeaderProps) => {
    const navigate = useNavigate();
    const meta = RULE_ENGINE_STATUS_META[detail.status];
    const config = detail.draftConfig ?? detail.config;
    const activeRules = (config?.rules ?? []).filter(rule => rule.active);
    const guardrailsSet =
        !!config &&
        config.guardrails.maxLimit > 0 &&
        config.guardrails.maxLimit >= config.guardrails.minLimit;
    const isLocked = pendingApprovalId !== null;

    return (
        <DetailHeader
            icon={<ExperimentOutlined />}
            title={detail.name}
            backLabel="Back to rule engines"
            onBack={() => navigate(ruleEnginesListPath())}
            tags={
                <>
                    <StatusTag tone={meta.tone} label={meta.label} />
                    {detail.version > 0 && (
                        <StatusTag tone="muted" dot={false} label={`v${detail.version} live`} />
                    )}
                    {detail.isDefault && (
                        <StatusTag tone="muted" dot={false} label="Default for new applications" />
                    )}
                </>
            }
            meta={engineLine(detail, form)}
            actions={
                <>
                    <Button disabled={isLocked || !dirty} loading={isSaving} onClick={onSave}>
                        Save draft
                    </Button>
                    <Button type="primary" disabled={isLocked} onClick={onPublish}>
                        Send for approval
                    </Button>
                </>
            }
            chips={[
                {
                    key: 'items',
                    icon: <StarOutlined />,
                    value: config?.scorecard.length ?? 0,
                    label: 'scorecard items',
                },
                {
                    key: 'tiers',
                    icon: <TrophyOutlined />,
                    value: config?.tiers.length ?? 0,
                    label: 'tiers',
                },
                {
                    key: 'rules',
                    icon: <ThunderboltOutlined />,
                    value: activeRules.length,
                    label: 'active rules',
                },
                {
                    key: 'guardrails',
                    icon: <SafetyOutlined />,
                    value: guardrailsSet ? 'Guardrails' : 'No guardrails',
                    label: guardrailsSet ? 'set' : 'yet',
                },
            ]}
            below={
                pendingApprovalId !== null && (
                    <PendingChangeBanner kind="engine" approvalId={pendingApprovalId} />
                )
            }
        />
    );
};

export default RuleEngineHeader;
