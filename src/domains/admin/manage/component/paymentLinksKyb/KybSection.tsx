import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

interface KybSectionProps {
    title: string;
    helper?: string;
    children: ReactNode;
}

const KybSection = ({ title, helper, children }: KybSectionProps) => (
    <Flex
        vertical
        gap={12}
        role="region"
        aria-label={title}
        className="rounded-xl border border-borderCard p-4"
    >
        <Flex vertical gap={2}>
            <Typography.Text className="text-sm font-semibold text-textHeadings">
                {title}
            </Typography.Text>
            {helper && (
                <Typography.Text className="text-xs text-textGreyLight">{helper}</Typography.Text>
            )}
        </Flex>
        {children}
    </Flex>
);

export default KybSection;
