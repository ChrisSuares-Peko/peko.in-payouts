import { ReactNode } from 'react';

import {
    ArrowRightOutlined,
    BankOutlined,
    FileTextOutlined,
    PauseCircleOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Col, Flex, Row, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { applicationsLink, approvalsLink, pausedAccountsLink, paymentsLink } from './overviewLinks';
import { applicationsLine, approvalsLine, pausedLine, paymentsLine } from './overviewText';
import { NextUpEntry, OverviewCounts } from '../../../types/postpaid/overview';

const { Text } = Typography;

type WaitingCardProps = {
    icon: ReactNode;
    title: string;
    count: number;
    unit: string;
    line: string;
    linkLabel: string;
    to: string;
};

const WaitingCard = ({ icon, title, count, unit, line, linkLabel, to }: WaitingCardProps) => (
    <Flex
        vertical
        gap={8}
        component="section"
        aria-label={title}
        className="h-full rounded-2xl border border-borderCard bg-white p-5"
    >
        <Flex align="center" gap={10}>
            <Flex
                align="center"
                justify="center"
                aria-hidden
                className="size-9 rounded-xl bg-bgIconCard text-lg text-brandColor"
            >
                {icon}
            </Flex>
            <Text className="text-sm font-semibold text-textHeadings">{title}</Text>
        </Flex>
        <Flex align="baseline" gap={6}>
            <Text className="text-3xl font-semibold text-textHeadings">{count}</Text>
            <Text className="text-sm text-textBody">{unit}</Text>
        </Flex>
        <Text className="text-xs text-muted">{line}</Text>
        <Link
            to={to}
            className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-brandColor"
        >
            {linkLabel}
            <ArrowRightOutlined className="text-xs" />
        </Link>
    </Flex>
);

type WaitingCardsProps = {
    counts: OverviewCounts;
    nextUp: NextUpEntry[];
};

const WaitingCards = ({ counts, nextUp }: WaitingCardsProps) => (
    <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
            <WaitingCard
                icon={<FileTextOutlined />}
                title="Applications"
                count={counts.applications.needingMe}
                unit="need you"
                line={applicationsLine(counts, nextUp)}
                linkLabel="Open applications"
                to={applicationsLink()}
            />
        </Col>
        <Col xs={24} md={12} xl={6}>
            <WaitingCard
                icon={<SafetyCertificateOutlined />}
                title="Approvals"
                count={counts.approvalsWaitingForMe}
                unit="waiting for you"
                line={approvalsLine(counts)}
                linkLabel="Open approvals"
                to={approvalsLink()}
            />
        </Col>
        <Col xs={24} md={12} xl={6}>
            <WaitingCard
                icon={<BankOutlined />}
                title="Bank transfers"
                count={counts.paymentsToVerify}
                unit="to verify"
                line={paymentsLine(counts)}
                linkLabel="Verify payments"
                to={paymentsLink()}
            />
        </Col>
        <Col xs={24} md={12} xl={6}>
            <WaitingCard
                icon={<PauseCircleOutlined />}
                title="Paused accounts"
                count={counts.accounts.frozen}
                unit="paused"
                line={pausedLine(counts)}
                linkLabel="Open accounts"
                to={pausedAccountsLink()}
            />
        </Col>
    </Row>
);

export default WaitingCards;
