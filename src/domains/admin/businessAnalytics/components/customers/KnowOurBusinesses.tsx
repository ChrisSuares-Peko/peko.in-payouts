import { useState } from 'react';

import { Card, Col, Flex, Row } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';

import { ProfileCompleteness, ProfileGroup, SegmentInsight, SegmentRow } from '../../types';
import {
    CARD_CLASS,
    CARD_SUBTITLE_CLASS,
    CARD_TITLE_CLASS,
    TABLE_CLASS,
    TILE_CLASS,
} from '../../utils/styles';
import ComingSoonOverlay from '../common/ComingSoonOverlay';
import InfoTip from '../common/InfoTip';
import PillToggle from '../common/PillToggle';
import PlaceholderBars from '../common/PlaceholderBars';
import SectionHeader from '../common/SectionHeader';

type SegmentBy = 'lineOfBusiness' | 'state' | 'size';

const SEGMENT_OPTIONS: { label: string; value: SegmentBy }[] = [
    { label: 'Line of business', value: 'lineOfBusiness' },
    { label: 'State', value: 'state' },
    { label: 'Size', value: 'size' },
];

// Grey bars in place of numbers until segment data is collected.
const renderGroupPlaceholder = () => (
    <span className="block h-2.5 w-32 rounded-full bg-borderDivider" />
);
const renderValuePlaceholder = () => (
    <span className="ml-auto block h-2.5 w-12 rounded-full bg-borderDivider" />
);

const SEGMENT_COLUMNS = [
    { title: 'Group', key: 'group', width: 220, render: renderGroupPlaceholder },
    ...[
        { title: 'Businesses', key: 'businesses', width: 110 },
        { title: 'Pay for a plan', key: 'payForPlan', width: 120 },
        { title: 'On Peko+', key: 'onPekoPlus', width: 100 },
        { title: 'Churned', key: 'churned', width: 100 },
        { title: 'GMV', key: 'gmv', width: 110 },
    ].map(column => ({ ...column, align: 'right' as const, render: renderValuePlaceholder })),
];

interface KnowOurBusinessesProps {
    profileGroups: ProfileGroup[];
    segmentInsights: SegmentInsight[];
    segments: SegmentRow[];
    completeness: ProfileCompleteness;
}

const KnowOurBusinesses = ({
    profileGroups,
    segmentInsights,
    segments,
    completeness,
}: KnowOurBusinessesProps) => {
    const [segmentBy, setSegmentBy] = useState<SegmentBy>('lineOfBusiness');

    const filledToday = (
        <Flex wrap="wrap" justify="center" gap="4px 16px" className="text-xs text-textGray">
            <span>Filled in today:</span>
            <span>
                Location <strong className="text-brandColor">{completeness.location}%</strong>
            </span>
            <span>
                Size <strong className="text-brandColor">{completeness.size}%</strong>
            </span>
            <span>
                Line of business{' '}
                <strong className="text-brandColor">{completeness.lineOfBusiness}%</strong>
            </span>
        </Flex>
    );

    return (
        <Flex vertical gap={12}>
            <SectionHeader
                index={4}
                title="Know our businesses"
                subtitle="What they do, where they are, how big they are, and how they use Peko."
            />
            <ComingSoonOverlay
                title="Business details are being collected"
                description="Industry, company size and location are only partly filled in today, so these sections switch on once the data is complete."
                footer={filledToday}
            >
                <Flex vertical gap={16}>
                    <Card className={CARD_CLASS}>
                        <Row gutter={[24, 24]}>
                            {profileGroups.map((group, i) => (
                                <Col
                                    key={group.key}
                                    xs={24}
                                    md={12}
                                    xl={6}
                                    className={i > 0 ? 'xl:border-l xl:border-borderDivider' : ''}
                                >
                                    <Flex vertical gap={12}>
                                        <Flex vertical>
                                            <Flex align="center" gap={6}>
                                                <TypographyText className={CARD_TITLE_CLASS}>
                                                    {group.title}
                                                </TypographyText>
                                                {group.info && (
                                                    <InfoTip
                                                        label={group.title}
                                                        text={group.info}
                                                    />
                                                )}
                                            </Flex>
                                            {group.subtitle && (
                                                <TypographyText className={CARD_SUBTITLE_CLASS}>
                                                    {group.subtitle}
                                                </TypographyText>
                                            )}
                                        </Flex>
                                        <PlaceholderBars rows={group.placeholderRows} />
                                    </Flex>
                                </Col>
                            ))}
                        </Row>
                    </Card>

                    <Card className={CARD_CLASS}>
                        <Flex vertical gap={16}>
                            <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                                <Flex vertical>
                                    <TypographyText className={CARD_TITLE_CLASS}>
                                        Segments
                                    </TypographyText>
                                    <TypographyText className={CARD_SUBTITLE_CLASS}>
                                        See which groups pay, churn and sell the most
                                    </TypographyText>
                                </Flex>
                                <PillToggle
                                    options={SEGMENT_OPTIONS}
                                    value={segmentBy}
                                    onChange={setSegmentBy}
                                />
                            </Flex>
                            <Row gutter={[12, 12]}>
                                {segmentInsights.map(insight => (
                                    <Col key={insight.key} xs={24} md={8}>
                                        <Flex vertical className={TILE_CLASS}>
                                            <TypographyText className="text-xs text-textGray">
                                                {insight.label}
                                            </TypographyText>
                                            <span className="mt-1.5 block h-3 w-24 rounded-full bg-borderDivider" />
                                        </Flex>
                                    </Col>
                                ))}
                            </Row>
                            <div className="w-full overflow-x-auto">
                                <GenericTable
                                    columns={SEGMENT_COLUMNS}
                                    dataSource={segments}
                                    rowKey="key"
                                    className={TABLE_CLASS}
                                />
                            </div>
                        </Flex>
                    </Card>
                </Flex>
            </ComingSoonOverlay>
        </Flex>
    );
};

export default KnowOurBusinesses;
