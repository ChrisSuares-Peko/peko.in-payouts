import { ReactNode } from 'react';

import { Typography } from 'antd';

const { Title, Text } = Typography;

interface TabHeaderProps {
    title: string;
    description: string;
    actions?: ReactNode;
}

const TabHeader = ({ title, description, actions }: TabHeaderProps) => (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
            <Title level={3} className="!mb-0 !text-textHeadings">
                {title}
            </Title>
            <Text className="text-sm text-textBody">{description}</Text>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
);

export default TabHeader;
