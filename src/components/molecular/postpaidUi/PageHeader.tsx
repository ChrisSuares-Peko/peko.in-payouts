import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

type PageHeaderProps = {
    title: string;
    tags?: ReactNode;
    meta?: ReactNode;
    actions?: ReactNode;
};

const PageHeader = ({ title, tags, meta, actions }: PageHeaderProps) => (
    <Flex justify="space-between" align="center" gap={16} wrap>
        <Flex align="center" gap={8} wrap>
            <Typography.Title
                level={4}
                className="!mb-0 !text-xl !font-semibold !leading-7 !text-ink"
            >
                {title}
            </Typography.Title>
            {tags}
        </Flex>
        {(meta || actions) && (
            <Flex align="center" gap={8} wrap>
                {meta && (
                    <Typography.Text className="text-sm text-inkMuted">{meta}</Typography.Text>
                )}
                {actions}
            </Flex>
        )}
    </Flex>
);

export default PageHeader;
