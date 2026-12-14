import { Card, Col, Flex, Progress, Row, theme } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import { SignupSource } from '../../types';
import { formatCount, percentOf } from '../../utils/format';
import { CARD_CLASS, CARD_SUBTITLE_CLASS, CARD_TITLE_CLASS, TILE_CLASS } from '../../utils/styles';
import SectionHeader from '../common/SectionHeader';

const SignupSources = ({ sources }: { sources: SignupSource[] }) => {
    const {
        token: { colorPrimary },
    } = theme.useToken();

    return (
        <Flex vertical gap={12} className="h-full">
            <SectionHeader
                index={1}
                title="Sign-ups and active usage"
                info="How businesses joined Peko: directly, through a partner, or through a reseller. “Using Peko” means they have placed an order or pay for a plan."
                subtitle="“Using” means they have placed an order or pay for a plan."
            />
            <Row gutter={[16, 16]} className="flex-1">
                {sources.map(source => {
                    const pct = percentOf(source.usingPeko, source.signedUp);
                    return (
                        <Col key={source.key} xs={24} md={8}>
                            <Card className={`${CARD_CLASS} [&_.ant-card-body]:!p-4`}>
                                <Flex vertical gap={14}>
                                    <Flex vertical>
                                        <TypographyText className={CARD_TITLE_CLASS}>
                                            {source.name}
                                        </TypographyText>
                                        <TypographyText className={CARD_SUBTITLE_CLASS}>
                                            {source.description}
                                        </TypographyText>
                                    </Flex>
                                    <Row gutter={[8, 8]}>
                                        <Col span={12}>
                                            <Flex vertical className={TILE_CLASS}>
                                                <TypographyText className="text-xs text-textGray">
                                                    Signed up
                                                </TypographyText>
                                                <TypographyText className="text-xl font-bold">
                                                    {formatCount(source.signedUp)}
                                                </TypographyText>
                                            </Flex>
                                        </Col>
                                        <Col span={12}>
                                            <Flex vertical className={TILE_CLASS}>
                                                <TypographyText className="text-xs text-textGray">
                                                    Using Peko
                                                </TypographyText>
                                                <TypographyText className="text-xl font-bold text-brandColor">
                                                    {formatCount(source.usingPeko)}
                                                </TypographyText>
                                            </Flex>
                                        </Col>
                                    </Row>
                                    <Flex vertical gap={6}>
                                        <Progress
                                            percent={pct}
                                            showInfo={false}
                                            strokeColor={colorPrimary}
                                            className="!m-0"
                                        />
                                        <TypographyText className="text-xs text-textGray">
                                            {source.signedUp > 0 ? (
                                                <>
                                                    <strong className="font-semibold text-textPrimary">
                                                        {pct}%
                                                    </strong>{' '}
                                                    of sign-ups are using Peko
                                                </>
                                            ) : (
                                                'No sign-ups yet'
                                            )}
                                        </TypographyText>
                                    </Flex>
                                </Flex>
                            </Card>
                        </Col>
                    );
                })}
            </Row>
        </Flex>
    );
};

export default SignupSources;
