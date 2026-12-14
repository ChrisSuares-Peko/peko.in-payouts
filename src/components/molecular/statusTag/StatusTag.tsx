import { ReactNode } from 'react';

import { Tag, Typography } from 'antd';

import { StatusTone, TAG_CLASS, TONE_CLASSES } from './statusTone';

type StatusTagProps = {
    tone: StatusTone;
    label: ReactNode;
    icon?: ReactNode;
    dot?: boolean;
    className?: string;
};

const Dot = () => (
    <Typography.Text className="!text-inherit text-[8px] leading-none" aria-hidden>
        ●
    </Typography.Text>
);

const StatusTag = ({ tone, label, icon, dot = true, className = '' }: StatusTagProps) => (
    <Tag
        bordered={false}
        icon={icon ?? (dot ? <Dot /> : undefined)}
        className={`${TAG_CLASS} inline-flex h-6 items-center gap-1.5 ${TONE_CLASSES[tone]} ${className}`}
    >
        {label}
    </Tag>
);

export default StatusTag;
