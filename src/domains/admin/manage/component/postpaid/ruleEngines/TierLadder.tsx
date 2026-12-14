import { Flex, Typography } from 'antd';

import type { StatusTone } from '@components/molecular/statusTag';

import { BAR_CLASSES } from './sectionIcons';
import { TierFormValues } from '../../../types/postpaid/ruleEngines';
import { formatMoney } from '../../../utils/postpaid/money';
import { MAX_SCORE } from '../../../utils/postpaid/ruleEngineForm';

const TONES: StatusTone[] = ['neutral', 'info', 'success', 'warning'];

type TierLadderProps = {
    tiers: TierFormValues[];
};

const TierLadder = ({ tiers }: TierLadderProps) => {
    const sorted = tiers
        .map(tier => ({ ...tier, from: Number(tier.minScore) }))
        .filter(tier => Number.isFinite(tier.from) && tier.minScore !== '')
        .sort((a, b) => a.from - b.from);
    if (sorted.length === 0) return null;

    return (
        <Flex vertical gap={6} className="rounded-xl bg-bgLightGray p-3">
            <Typography.Text className="text-xs text-textGreyLight">
                Score ladder, 0 to {MAX_SCORE}
            </Typography.Text>
            <Flex gap={4}>
                {sorted.map((tier, index) => {
                    const to = index + 1 < sorted.length ? sorted[index + 1].from : MAX_SCORE;
                    const width = Math.max(to - tier.from, 4);
                    return (
                        <Flex
                            key={`${tier.name}-${index}`}
                            vertical
                            gap={4}
                            className="min-w-0"
                            style={{ flexGrow: width, flexBasis: 0 }}
                        >
                            <Flex
                                className={`h-2 rounded-full ${BAR_CLASSES[TONES[index % TONES.length]]}`}
                            />
                            <Typography.Text
                                ellipsis
                                className="text-xs font-medium text-textHeadings"
                            >
                                {tier.name || 'Unnamed'}
                            </Typography.Text>
                            <Typography.Text ellipsis className="text-xs text-textGreyLight">
                                {tier.from}+ · {formatMoney(Number(tier.baseLimit) || 0)}
                            </Typography.Text>
                        </Flex>
                    );
                })}
            </Flex>
        </Flex>
    );
};

export default TierLadder;
