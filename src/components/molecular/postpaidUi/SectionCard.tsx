import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

import { CARD_SHADOW } from './statusTone';

type SectionCardProps = {
    title?: ReactNode;
    extra?: ReactNode;
    children: ReactNode;
    className?: string;
    bodyClassName?: string;
    gap?: number;
};

const SectionCard = ({
    title,
    extra,
    children,
    className = '',
    bodyClassName = 'p-6',
    gap = 16,
}: SectionCardProps) => (
    <Flex vertical className={`rounded-2xl bg-white ${CARD_SHADOW} ${className}`}>
        {title && (
            <Flex
                justify="space-between"
                align="center"
                gap={12}
                wrap
                className="border-b border-lineLight px-6 py-3"
            >
                <Typography.Title
                    level={5}
                    className="!mb-0 !text-base !font-semibold !leading-6 !text-ink"
                >
                    {title}
                </Typography.Title>
                {extra}
            </Flex>
        )}
        <Flex vertical gap={gap} className={bodyClassName}>
            {children}
        </Flex>
    </Flex>
);

export default SectionCard;
