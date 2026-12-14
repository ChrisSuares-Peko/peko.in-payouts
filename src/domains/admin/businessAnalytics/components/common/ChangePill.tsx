import { Tag } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import { Change, ChangeTone } from '../../types';
import { changeLabel } from '../../utils/services';

const PILL_TONE: Record<ChangeTone, string> = {
    up: '!bg-success-surface !text-success',
    new: '!bg-success-surface !text-success',
    down: '!bg-danger-surface !text-danger',
    flat: '!bg-surfaceGray !text-textGray',
    none: '!bg-surfaceGray !text-textGray',
};

const TEXT_TONE: Record<ChangeTone, string> = {
    up: 'text-success',
    new: 'text-success',
    down: 'text-danger',
    flat: 'text-textGray',
    none: 'text-textGray',
};

const spokenLabel = (change: Change) => {
    if (change.tone === 'up') return `Up ${change.text}`;
    if (change.tone === 'down') return `Down ${change.text}`;
    if (change.tone === 'new') return 'New';
    return 'No change';
};

interface ChangePillProps {
    change: Change;
    variant?: 'pill' | 'text';
}

const ChangePill = ({ change, variant = 'pill' }: ChangePillProps) =>
    variant === 'pill' ? (
        <Tag
            bordered={false}
            aria-label={spokenLabel(change)}
            className={`!m-0 whitespace-nowrap !rounded-full !px-2 !text-[11px] !font-semibold ${PILL_TONE[change.tone]}`}
        >
            {changeLabel(change)}
        </Tag>
    ) : (
        <TypographyText
            aria-label={spokenLabel(change)}
            className={`whitespace-nowrap text-sm font-semibold ${TEXT_TONE[change.tone]}`}
        >
            {changeLabel(change)}
        </TypographyText>
    );

export default ChangePill;
