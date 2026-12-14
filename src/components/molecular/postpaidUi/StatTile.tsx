import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

export type TileTone = 'peach' | 'lavender' | 'mint' | 'lilac';

const TONE_BG: Record<TileTone, string> = {
    peach: 'bg-tilePeach',
    lavender: 'bg-tileLavender',
    mint: 'bg-tileMint',
    lilac: 'bg-tileLilac',
};

type StatTileProps = {
    tone: TileTone;
    icon: ReactNode;
    label: string;
    value: ReactNode;
};

const StatTile = ({ tone, icon, label, value }: StatTileProps) => (
    <Flex vertical gap={16} className={`min-w-0 flex-[1_1_220px] rounded-2xl p-6 ${TONE_BG[tone]}`}>
        <Flex
            align="center"
            justify="center"
            className="size-10 shrink-0 rounded-full bg-white text-lg text-ink"
        >
            {icon}
        </Flex>
        <Flex vertical gap={4} className="min-w-0">
            <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                {label}
            </Typography.Text>
            <Typography.Text className="text-2xl leading-8 text-ink">{value}</Typography.Text>
        </Flex>
    </Flex>
);

export default StatTile;
