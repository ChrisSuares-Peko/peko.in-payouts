import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

type ReviewCardProps = {
    title: ReactNode;
    subtitle?: ReactNode;
    extra?: ReactNode;
    children: ReactNode;
    className?: string;
};

const ReviewCard = ({ title, subtitle, extra, children, className = '' }: ReviewCardProps) => (
    <Flex
        vertical
        gap={16}
        className={`rounded-2xl border border-borderCard bg-white p-5 ${className}`}
    >
        <Flex justify="space-between" align="start" gap={12} wrap>
            <Flex vertical gap={2}>
                <Typography.Title
                    level={5}
                    className="!mb-0 !text-base !font-semibold !text-textHeadings"
                >
                    {title}
                </Typography.Title>
                {subtitle && (
                    <Typography.Text className="text-sm text-muted">{subtitle}</Typography.Text>
                )}
            </Flex>
            {extra}
        </Flex>
        {children}
    </Flex>
);

export default ReviewCard;
