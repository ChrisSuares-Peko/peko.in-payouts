import { Card, Flex } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import Caption from './Caption';
import InfoTip from './InfoTip';
import { KpiItem, ValueTone } from '../../types';
import { CARD_CLASS, HIGHLIGHT_CARD_CLASS } from '../../utils/styles';

const VALUE_TONE: Record<ValueTone, string> = {
    brand: 'text-brandColor',
    success: 'text-success',
    ink: '',
};

const StatCard = ({ item }: { item: KpiItem }) => (
    <Card className={`${CARD_CLASS} ${item.highlight ? HIGHLIGHT_CARD_CLASS : ''}`}>
        <Flex vertical gap={8}>
            <Flex align="center" gap={6}>
                <TypographyText className="text-sm text-textGray">{item.label}</TypographyText>
                <InfoTip label={item.label} text={item.info} />
            </Flex>
            {item.emptyText ? (
                <TypographyText className="text-sm font-medium text-textGray">
                    {item.emptyText}
                </TypographyText>
            ) : (
                <>
                    <TypographyText
                        className={`text-2xl font-bold leading-none ${VALUE_TONE[item.tone]}`}
                    >
                        {item.value}
                    </TypographyText>
                    <Caption parts={item.caption} />
                </>
            )}
        </Flex>
    </Card>
);

export default StatCard;
