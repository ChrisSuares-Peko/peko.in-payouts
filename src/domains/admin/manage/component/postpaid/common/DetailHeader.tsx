import { ReactNode } from 'react';

import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';

import StatChip from './StatChip';

const { Title, Text } = Typography;

export type HeaderChip = { key: string; icon: ReactNode; value: ReactNode; label: string };

type DetailHeaderProps = {
    icon: ReactNode;
    title: ReactNode;
    tags?: ReactNode;
    meta?: ReactNode;
    contact?: ReactNode;
    actions?: ReactNode;
    backLabel: string;
    onBack: () => void;
    chips?: HeaderChip[];
    below?: ReactNode;
};

const DetailHeader = ({
    icon,
    title,
    tags,
    meta,
    contact,
    actions,
    backLabel,
    onBack,
    chips = [],
    below,
}: DetailHeaderProps) => (
    <Flex vertical gap={16} className="rounded-2xl border border-borderCard bg-white p-5 sm:px-6">
        <Flex justify="space-between" align="start" gap={16} wrap>
            <Flex align="start" gap={12} className="min-w-0">
                <Button
                    type="text"
                    icon={<ArrowLeftOutlined />}
                    aria-label={backLabel}
                    onClick={onBack}
                    className="shrink-0 text-textBody"
                />
                <Flex
                    align="center"
                    justify="center"
                    aria-hidden
                    className="size-10 shrink-0 rounded-xl bg-bgIconCard text-xl text-brandColor"
                >
                    {icon}
                </Flex>
                <Flex vertical gap={4} className="min-w-0">
                    <Flex align="center" gap={8} wrap>
                        <Title level={4} className="!mb-0 !text-textHeadings">
                            {title}
                        </Title>
                        {tags}
                    </Flex>
                    {meta && <Text className="text-sm text-textBody">{meta}</Text>}
                    {contact && <Text className="text-sm text-muted">{contact}</Text>}
                </Flex>
            </Flex>
            {actions && (
                <Flex gap={8} wrap className="shrink-0">
                    {actions}
                </Flex>
            )}
        </Flex>
        {chips.length > 0 && (
            <Flex gap={8} wrap>
                {chips.map(chip => (
                    <StatChip
                        key={chip.key}
                        icon={chip.icon}
                        value={chip.value}
                        label={chip.label}
                    />
                ))}
            </Flex>
        )}
        {below}
    </Flex>
);

export default DetailHeader;
