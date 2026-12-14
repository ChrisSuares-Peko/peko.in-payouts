import { Card, Col, Flex, Rate, Row } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import { BarItem, CancellationReason, SupportSummary } from '../../types';
import { formatCount } from '../../utils/format';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS, TILE_CLASS } from '../../utils/styles';
import BarList from '../common/BarList';
import ComingSoonOverlay from '../common/ComingSoonOverlay';
import InfoTip from '../common/InfoTip';
import SectionHeader from '../common/SectionHeader';

interface CancellationsFeedbackProps {
    reasons: CancellationReason[];
    timeBeforeLeaving: BarItem[];
    averageRating: number | null;
    support: SupportSummary;
    supportIssues: BarItem[];
}

const PanelTitle = ({ title, info, note }: { title: string; info: string; note: string }) => (
    <Flex vertical>
        <Flex align="center" gap={6}>
            <TypographyText className={CARD_TITLE_CLASS}>{title}</TypographyText>
            <InfoTip label={title} text={info} />
        </Flex>
        <TypographyText className={CARD_SUBTITLE_CLASS}>{note}</TypographyText>
    </Flex>
);

const SubHeading = ({ children }: { children: string }) => (
    <TypographyText className="text-sm font-semibold">{children}</TypographyText>
);

const CancellationsFeedback = ({
    reasons,
    timeBeforeLeaving,
    averageRating,
    support,
    supportIssues,
}: CancellationsFeedbackProps) => (
    <Flex vertical gap={12}>
        <SectionHeader index={3} title="Cancellations and feedback" />
        <ComingSoonOverlay
            title="Cancellations and feedback"
            description="Coming soon. The product team is adding this."
        >
            <Card className={`${CARD_CLASS} [&_.ant-card-body]:!p-0`}>
                <Row>
                    {/* Stacked below lg: a bottom divider separates the halves; lg+ keeps the side divider. */}
                    <Col
                        xs={24}
                        lg={12}
                        className="border-b border-borderDivider p-4 sm:p-6 lg:border-b-0 lg:border-r"
                    >
                        <Flex vertical gap={16}>
                            <PanelTitle
                                title="Reasons for cancellation"
                                info="Why customers cancel. Coming soon: the product team is adding a reason picker to the cancel flow."
                                note="Coming soon. The product team is adding this."
                            />
                            <Row gutter={[10, 10]}>
                                {reasons.map(reason => (
                                    <Col key={reason.key} xs={24} sm={12}>
                                        <Flex
                                            align="center"
                                            gap={10}
                                            className="rounded-[10px] border border-dashed border-borderGray px-3 py-2.5"
                                        >
                                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brandColor text-xs font-semibold text-white">
                                                {reason.key}
                                            </span>
                                            <TypographyText className="flex-1 text-sm">
                                                {reason.label}
                                            </TypographyText>
                                            <TypographyText className="text-sm font-semibold text-textGray">
                                                {reason.count === null
                                                    ? '—'
                                                    : formatCount(reason.count)}
                                            </TypographyText>
                                        </Flex>
                                    </Col>
                                ))}
                            </Row>
                            <Flex vertical gap={12}>
                                <Flex align="center" gap={6}>
                                    <SubHeading>
                                        Time on Peko before leaving · lost subscriptions
                                    </SubHeading>
                                    <InfoTip
                                        label="Time on Peko before leaving"
                                        text="How long customers stayed, from their first paid plan, before leaving."
                                    />
                                </Flex>
                                <BarList items={timeBeforeLeaving} />
                            </Flex>
                        </Flex>
                    </Col>

                    <Col xs={24} lg={12} className="p-4 sm:p-6">
                        <Flex vertical gap={16}>
                            <PanelTitle
                                title="Feedback & ratings"
                                info="Customer ratings (coming soon) and support tickets: raised, still open and closed."
                                note="Coming soon. The product team is adding this."
                            />
                            <Flex align="center" wrap="wrap" gap={12} className={TILE_CLASS}>
                                <Rate disabled allowHalf value={averageRating ?? 0} />
                                <TypographyText className="text-base font-semibold">
                                    {averageRating === null ? '—' : averageRating.toFixed(1)}
                                </TypographyText>
                                <TypographyText className="text-sm text-textGray">
                                    Average rating
                                </TypographyText>
                            </Flex>
                            <Row gutter={[10, 10]}>
                                <Col span={8}>
                                    <Flex vertical className={TILE_CLASS}>
                                        <TypographyText className="text-xs text-textGray">
                                            Support tickets
                                        </TypographyText>
                                        <TypographyText className="text-xl font-bold">
                                            {formatCount(support.total)}
                                        </TypographyText>
                                    </Flex>
                                </Col>
                                <Col span={8}>
                                    <Flex
                                        vertical
                                        className="rounded-[10px] bg-brandColor/5 px-3 py-2.5"
                                    >
                                        <TypographyText className="text-xs text-textGray">
                                            Still open
                                        </TypographyText>
                                        <TypographyText className="text-xl font-bold text-brandColor">
                                            {formatCount(support.open)}
                                        </TypographyText>
                                    </Flex>
                                </Col>
                                <Col span={8}>
                                    <Flex vertical className={TILE_CLASS}>
                                        <TypographyText className="text-xs text-textGray">
                                            Closed
                                        </TypographyText>
                                        <TypographyText className="text-xl font-bold">
                                            {formatCount(support.closed)}
                                        </TypographyText>
                                    </Flex>
                                </Col>
                            </Row>
                            <Flex vertical gap={12}>
                                <SubHeading>Most common support issues</SubHeading>
                                <BarList items={supportIssues} />
                            </Flex>
                        </Flex>
                    </Col>
                </Row>
            </Card>
        </ComingSoonOverlay>
    </Flex>
);

export default CancellationsFeedback;
