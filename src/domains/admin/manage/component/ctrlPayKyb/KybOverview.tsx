import { ReactNode } from 'react';

import {
    CheckCircleFilled,
    ClockCircleFilled,
    CloseCircleFilled,
    EditFilled,
    StopFilled,
    TeamOutlined,
} from '@ant-design/icons';
import { Button, Col, Flex, Row, Skeleton, Typography } from 'antd';

import { CTRLPAY_KYB_STATUS_META } from './statusMeta';
import { CtrlPayKybStatus, CtrlPayKybSummary } from '../../types/ctrlPayKyb';

const STATUS_ICONS: Record<CtrlPayKybStatus, ReactNode> = {
    IN_PROGRESS: <EditFilled />,
    SUBMITTED: <ClockCircleFilled />,
    APPROVED: <CheckCircleFilled />,
    REJECTED: <CloseCircleFilled />,
    BLOCKED: <StopFilled />,
};

const TILE_COUNT = Object.keys(CTRLPAY_KYB_STATUS_META).length + 1;

interface TileBodyProps {
    icon: ReactNode;
    accent: string;
    label: string;
    value: number;
    caption: string;
}

const TileBody = ({ icon, accent, label, value, caption }: TileBodyProps) => (
    <Flex vertical gap={10} align="start">
        <Flex
            align="center"
            justify="center"
            className="size-9 rounded-full bg-white text-base"
            style={{ color: accent }}
        >
            {icon}
        </Flex>
        <Flex vertical gap={2} align="start">
            <Typography.Text className="text-sm leading-snug text-textBody">
                {label}
            </Typography.Text>
            <Typography.Text className="text-xl font-semibold leading-tight text-textHeadings xl:text-2xl">
                {value}
            </Typography.Text>
            <Typography.Text className="text-xs text-textGreyLight">{caption}</Typography.Text>
        </Flex>
    </Flex>
);

interface Props {
    summary: CtrlPayKybSummary | null;
    loading: boolean;
    activeStatus: CtrlPayKybStatus | '';
    onSelectStatus: (status: CtrlPayKybStatus | '') => void;
}

const KybOverview = ({ summary, loading, activeStatus, onSelectStatus }: Props) => {
    if (!summary) {
        if (!loading) return null;
        return (
            <Row gutter={[16, 16]} data-testid="kyb-overview-loading">
                {Array.from({ length: TILE_COUNT }, (_, index) => (
                    <Col key={index} xs={12} md={8} xl={4}>
                        <Skeleton.Button active block style={{ height: 112, borderRadius: 16 }} />
                    </Col>
                ))}
            </Row>
        );
    }

    return (
        <Row gutter={[16, 16]} align="stretch">
            <Col xs={12} md={8} xl={4}>
                <Flex
                    vertical
                    className="h-full rounded-2xl px-5 py-4"
                    style={{ backgroundColor: '#F6EBF4' }}
                >
                    <TileBody
                        icon={<TeamOutlined />}
                        accent="#9333EA"
                        label="Total Corporates"
                        value={summary.total}
                        caption="Linked to CTRLPay"
                    />
                </Flex>
            </Col>
            {(Object.keys(CTRLPAY_KYB_STATUS_META) as CtrlPayKybStatus[]).map(status => {
                const meta = CTRLPAY_KYB_STATUS_META[status];
                const isActive = activeStatus === status;
                return (
                    <Col key={status} xs={12} md={8} xl={4}>
                        <Button
                            type="text"
                            aria-pressed={isActive}
                            onClick={() => onSelectStatus(isActive ? '' : status)}
                            className="!flex !h-full !w-full !items-start !whitespace-normal !rounded-2xl !px-5 !py-4 !text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                            style={{
                                backgroundColor: meta.bg,
                                boxShadow: isActive ? `0 0 0 2px ${meta.color}` : undefined,
                            }}
                        >
                            <TileBody
                                icon={STATUS_ICONS[status]}
                                accent={meta.color}
                                label={meta.label}
                                value={summary[status] ?? 0}
                                caption={meta.caption}
                            />
                        </Button>
                    </Col>
                );
            })}
        </Row>
    );
};

export default KybOverview;
