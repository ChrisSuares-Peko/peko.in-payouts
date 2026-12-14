import type { StatusTone } from '@components/molecular/statusTag';
import { paths } from '@routes/paths';

import { RuleEngineStatus } from '../../../types/postpaid/ruleEngines';

export const RULE_ENGINE_STATUS_META: Record<
    RuleEngineStatus,
    { tone: StatusTone; label: string }
> = {
    draft: { tone: 'neutral', label: 'Draft' },
    active: { tone: 'success', label: 'Active' },
    archived: { tone: 'neutral', label: 'Retired' },
};

export const RULE_ENGINE_STATUS_OPTIONS: { label: string; value: RuleEngineStatus | '' }[] = [
    { value: '', label: 'All statuses' },
    ...(Object.keys(RULE_ENGINE_STATUS_META) as RuleEngineStatus[]).map(value => ({
        value,
        label: RULE_ENGINE_STATUS_META[value].label,
    })),
];

export const ruleEnginesListPath = () =>
    `${paths.systemUser.postpaid}/${paths.postpaidAdmin.ruleEngines}`;

export const ruleEngineDetailPath = (id: string) => `${ruleEnginesListPath()}/${id}`;
