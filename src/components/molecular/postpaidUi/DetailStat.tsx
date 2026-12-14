import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

type DetailStatProps = {
    label: string;
    value: ReactNode;
    size?: 'md' | 'lg' | 'xl';
    extra?: ReactNode;
};

const VALUE_CLASS = {
    md: 'text-2xl leading-8',
    lg: 'text-3xl leading-10',
    xl: 'text-[38px] leading-[51px]',
};

const DetailStat = ({ label, value, size = 'md', extra }: DetailStatProps) => (
    <Flex vertical gap={4} className="min-w-0">
        <Typography.Text className="text-sm leading-[22px] text-inkMuted">{label}</Typography.Text>
        <Flex align="center" gap={8}>
            <Typography.Text className={`${VALUE_CLASS[size]} text-ink`}>{value}</Typography.Text>
            {extra}
        </Flex>
    </Flex>
);

export default DetailStat;
