import { ReactNode } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Flex, Tooltip, Typography } from 'antd';

// Help text lives in an info-icon tooltip next to the label; only values, choices and
// errors stay on screen (same pattern as the rest of Payroll settings).
export const InfoTip = ({ title, label }: { title: ReactNode; label: string }) => (
    <Tooltip title={title}>
        <Typography.Text type="secondary" className="cursor-help text-[13px]" aria-label={label}>
            <InfoCircleOutlined />
        </Typography.Text>
    </Tooltip>
);

export const SectionTitle = ({ title, tip }: { title: string; tip?: ReactNode }) => (
    <Flex align="center" gap={6} className="mt-2">
        <Typography.Text className="text-sm font-semibold text-textHeadings">
            {title}
        </Typography.Text>
        {tip && <InfoTip title={tip} label={`About ${title}`} />}
    </Flex>
);

type FieldProps = {
    label: string;
    tip?: ReactNode;
    extra?: ReactNode;
    error?: string;
    children: ReactNode;
};

export const Field = ({ label, tip, extra, error, children }: FieldProps) => (
    <Flex vertical gap={6}>
        <Flex align="center" gap={6}>
            <Typography.Text className="text-sm">{label}</Typography.Text>
            {tip && <InfoTip title={tip} label={`About ${label}`} />}
        </Flex>
        {children}
        {extra && (
            <Typography.Text type="secondary" className="text-xs">
                {extra}
            </Typography.Text>
        )}
        {error && (
            <Typography.Text type="danger" className="text-xs">
                {error}
            </Typography.Text>
        )}
    </Flex>
);
