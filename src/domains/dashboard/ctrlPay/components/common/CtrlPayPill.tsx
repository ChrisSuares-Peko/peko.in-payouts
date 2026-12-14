import { Tag, Tooltip } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';

import { PillTone } from '../../types';

const TONE_CLASS: Record<PillTone, string> = {
    success: 'bg-success-surface text-success',
    warning: 'bg-warning-surface text-warning',
    danger: 'bg-danger-surface text-danger',
    info: 'bg-bgLightBlue text-bgDodgerblue',
    neutral: 'bg-listBg text-textBody',
};

interface CtrlPayPillProps {
    label: string;
    tone: PillTone;
    tooltip?: string;
}

const CtrlPayPill = ({ label, tone, tooltip }: CtrlPayPillProps) => {
    const pill = (
        <Tag
            bordered={false}
            className={cn(
                'm-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium leading-none',
                TONE_CLASS[tone]
            )}
        >
            {label}
        </Tag>
    );
    return tooltip ? (
        <Tooltip title={tooltip}>
            <span className="inline-flex cursor-help">{pill}</span>
        </Tooltip>
    ) : (
        pill
    );
};

export default CtrlPayPill;
