import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

export type NoteTone = 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASS: Record<NoteTone, string> = {
    info: 'border-noteInfoBorder bg-noteInfoBg',
    success: 'border-noteSuccessBorder bg-noteSuccessBg',
    warning: 'border-noteWarningBorder bg-noteWarningBg',
    danger: 'border-noteDangerBorder bg-noteDangerBg',
};

type NoteProps = {
    tone?: NoteTone;
    message: ReactNode;
    action?: ReactNode;
    children?: ReactNode;
};

const Note = ({ tone = 'info', message, action, children }: NoteProps) => (
    <Flex
        role="status"
        align={children ? 'start' : 'center'}
        gap={8}
        wrap
        className={`rounded-xl border ${children ? 'px-6 py-5' : 'px-3 py-2'} ${TONE_CLASS[tone]}`}
    >
        <Flex vertical gap={4} className="min-w-0 flex-[1_1_220px]">
            <Typography.Text
                className={`${children ? 'text-base leading-6' : 'text-sm leading-[22px]'} text-ink`}
            >
                {message}
            </Typography.Text>
            {children}
        </Flex>
        {action}
    </Flex>
);

export default Note;
