import { Card, Flex } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import InfoTip from './InfoTip';
import { Performer } from '../../types';
import { formatCompactINR } from '../../utils/format';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS } from '../../utils/styles';

interface RankListProps {
    title: string;
    info: string;
    items: Performer[];
    limit?: number;
    emptyText?: string;
}

const RankList = ({ title, info, items, limit = 5, emptyText = 'None yet' }: RankListProps) => (
    <Card className={CARD_CLASS}>
        <Flex vertical className="mb-3">
            <Flex align="center" gap={6}>
                <TypographyText className={CARD_TITLE_CLASS}>{title}</TypographyText>
                <InfoTip label={title} text={info} />
            </Flex>
            <TypographyText className={CARD_SUBTITLE_CLASS}>
                Ranked by GMV from the businesses they referred
            </TypographyText>
        </Flex>
        <ol className="m-0 flex list-none flex-col p-0">
            {items.map((item, i) => {
                // No highlight for a #1 at ₹0; it only ranks first on the name tie-break.
                const isTop = i === 0 && item.sales > 0;
                return (
                    <li
                        key={item.key}
                        className={`flex items-center gap-4 py-3 ${i < items.length - 1 ? 'border-b border-borderDivider' : ''}`}
                    >
                        <TypographyText
                            className={`w-4 text-sm font-semibold ${isTop ? 'text-brandColor' : ''}`}
                        >
                            {i + 1}
                        </TypographyText>
                        <Flex vertical className="min-w-0 flex-1">
                            <TypographyText className="truncate text-sm font-medium">
                                {item.name}
                            </TypographyText>
                            <TypographyText className="text-xs text-textGray">
                                {item.businesses}{' '}
                                {item.businesses === 1 ? 'business' : 'businesses'}
                            </TypographyText>
                        </Flex>
                        <TypographyText
                            className={`text-sm font-semibold ${isTop ? 'text-brandColor' : ''}`}
                        >
                            {formatCompactINR(item.sales)}
                        </TypographyText>
                    </li>
                );
            })}
        </ol>
        {items.length > 0 && items.length < limit && (
            <TypographyText className="mt-2 block text-sm text-textGray">
                Only {items.length} so far
            </TypographyText>
        )}
        {items.length === 0 && (
            <TypographyText className="block text-sm text-textGray">{emptyText}</TypographyText>
        )}
    </Card>
);

export default RankList;
