import { ReactNode } from 'react';

import {
    CloseCircleOutlined,
    ColumnHeightOutlined,
    EyeOutlined,
    PlayCircleOutlined,
    RiseOutlined,
    RocketOutlined,
    SafetyOutlined,
    ShopOutlined,
    StarOutlined,
    ThunderboltOutlined,
    TrophyOutlined,
} from '@ant-design/icons';

import { StatusTone, TONE_CLASSES } from '@components/molecular/statusTag';

import { RuleEffect, RuleEngineSection, RuleEngineStep } from '../../../types/postpaid/ruleEngines';

export const SECTION_ICONS: Record<RuleEngineSection, ReactNode> = {
    scorecard: <StarOutlined />,
    tiers: <TrophyOutlined />,
    rules: <ThunderboltOutlined />,
    guardrails: <SafetyOutlined />,
    services: <ShopOutlined />,
    test: <PlayCircleOutlined />,
    publish: <RocketOutlined />,
};

export const EFFECT_ICONS: Record<RuleEffect, { icon: ReactNode; classes: string }> = {
    decline: { icon: <CloseCircleOutlined />, classes: 'bg-danger-surface text-danger' },
    cap: { icon: <ColumnHeightOutlined />, classes: TONE_CLASSES.warning },
    multiply: { icon: <RiseOutlined />, classes: TONE_CLASSES.success },
    review: { icon: <EyeOutlined />, classes: TONE_CLASSES.info },
};

export const STEP_KIND_TONE: Record<RuleEngineStep['kind'], StatusTone> = {
    score: 'info',
    tier: 'success',
    rule: 'warning',
    guardrail: 'neutral',
};

export const BAR_CLASSES: Record<StatusTone, string> = {
    info: 'bg-statusInfoText',
    success: 'bg-statusSuccessText',
    warning: 'bg-statusWarningText',
    neutral: 'bg-statusNeutralText',
    muted: 'bg-muted',
};
