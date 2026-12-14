import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

type StatChipProps = {
    icon: ReactNode;
    value: ReactNode;
    label: string;
};

const StatChip = ({ icon, value, label }: StatChipProps) => (
    <Flex
        align="center"
        gap={8}
        className="rounded-full border border-borderCard bg-white px-3 py-1.5 shadow-sm"
    >
        <Flex align="center" className="text-base text-brandColor">
            {icon}
        </Flex>
        <Typography.Text className="text-sm font-semibold text-textHeadings">
            {value}
        </Typography.Text>
        <Typography.Text className="text-xs text-textGreyLight">{label}</Typography.Text>
    </Flex>
);

export default StatChip;
