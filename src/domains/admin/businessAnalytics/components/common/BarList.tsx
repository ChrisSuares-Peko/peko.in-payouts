import { Flex } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import { BarItem } from '../../types';
import { formatCount } from '../../utils/format';

interface BarListProps {
    items: BarItem[];
    // Tailwind width class for the label column, e.g. 'w-32'.
    labelClassName?: string;
}

// Horizontal bars: the largest value is solid brand, the rest a light tint of it.
// Labels are narrower below `sm` so the bar keeps room on phones; sm and up is unchanged.
const BarList = ({ items, labelClassName = 'w-28 sm:w-36' }: BarListProps) => {
    const max = Math.max(0, ...items.map(item => item.value));

    return (
        <Flex vertical gap={12}>
            {items.map(item => (
                <Flex key={item.key} align="center" gap={12}>
                    <TypographyText className={`shrink-0 truncate text-sm ${labelClassName}`}>
                        {item.label}
                    </TypographyText>
                    <div className="h-2 flex-1 rounded-full bg-borderDivider">
                        <div
                            className={`h-2 rounded-full ${item.value === max && max > 0 ? 'bg-brandColor' : 'bg-brandColor/25'}`}
                            style={{ width: `${max > 0 ? (item.value / max) * 100 : 0}%` }}
                        />
                    </div>
                    <TypographyText className="min-w-10 shrink-0 text-end text-sm font-medium">
                        {formatCount(item.value)}
                    </TypographyText>
                </Flex>
            ))}
        </Flex>
    );
};

export default BarList;
