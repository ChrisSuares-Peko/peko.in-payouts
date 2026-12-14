import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

type SectionCardProps = {
    title: string;
    subtitle?: string;
    icon?: ReactNode;
    extra?: ReactNode;
    children: ReactNode;
};

const SectionCard = ({ title, subtitle, icon, extra, children }: SectionCardProps) => (
    <Flex vertical gap={12} className="rounded-xl border border-borderCard p-4">
        <Flex justify="space-between" align="start" gap={12} wrap>
            <Flex align="start" gap={10}>
                {icon && (
                    <Flex
                        align="center"
                        justify="center"
                        className="size-9 shrink-0 rounded-lg bg-bgIconCard text-base text-brandColor"
                    >
                        {icon}
                    </Flex>
                )}
                <Flex vertical gap={2}>
                    <Typography.Text className="text-sm font-semibold text-textHeadings">
                        {title}
                    </Typography.Text>
                    {subtitle && (
                        <Typography.Text className="text-xs text-textBody">
                            {subtitle}
                        </Typography.Text>
                    )}
                </Flex>
            </Flex>
            {extra}
        </Flex>
        {children}
    </Flex>
);

export default SectionCard;
