import { ReactNode } from 'react';

import { Flex } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import InfoTip from './InfoTip';

interface SectionHeaderProps {
    index: ReactNode;
    title: string;
    info?: string;
    subtitle?: string;
    // Keeps an empty subtitle line so this section's content starts level with a neighbouring
    // section that has a subtitle (e.g. Plans beside Sign-ups).
    reserveSubtitleSpace?: boolean;
}

const SectionHeader = ({
    index,
    title,
    info,
    subtitle,
    reserveSubtitleSpace,
}: SectionHeaderProps) => (
    // Badge in its own column; heading and subtitle stack in the next one, so the subtitle always
    // starts exactly where the heading text starts. The badge (28px) matches text-xl's 28px line.
    <Flex align="start" gap={10}>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brandColor text-sm font-semibold text-white">
            {index}
        </span>
        <Flex vertical gap={2}>
            <Flex align="center" gap={10}>
                <TypographyText className="text-xl font-semibold">{title}</TypographyText>
                {info && <InfoTip label={title} text={info} />}
            </Flex>
            {(subtitle || reserveSubtitleSpace) && (
                <TypographyText className="text-xs text-textGray">{subtitle || ' '}</TypographyText>
            )}
        </Flex>
    </Flex>
);

export default SectionHeader;
