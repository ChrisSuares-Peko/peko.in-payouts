import { useState } from 'react';

import { ReloadOutlined } from '@ant-design/icons';
import { Button, Flex, Grid, Skeleton, Typography } from 'antd';

import { POSTPAID_PROMO_ENABLED } from '@src/config-global';
import { useAppSelector } from '@src/hooks/store';

import PostpaidSummaryContent from './PostpaidSummaryContent';
import { SummaryIconTile } from './SummaryHead';
import SummaryPayModal from './SummaryPayModal';
import usePostpaidSummary, { refreshPostpaidSummary } from '../../hooks/usePostpaidSummary';
import { hidePromo, isPromoHidden, sessionKeyOf } from '../../utils/promoDismiss';

const FRAME = 'w-full rounded-2xl border border-solid p-5';
const PLAIN_FRAME = `${FRAME} border-lineLight bg-white`;
const PROMO_FRAME = `${FRAME} border-brandBorder bg-[linear-gradient(160deg,theme(colors.bgLightPink)_0%,#ffffff_60%)]`;

type BoneProps = { width?: number; height: number; radius?: number };

const Bone = ({ width, height, radius = 6 }: BoneProps) => (
    <Skeleton.Button
        active
        block={!width}
        className="flex leading-[0]"
        style={{ width: width ?? '100%', minWidth: 0, height, borderRadius: radius }}
    />
);

const LoadingBody = () => (
    <Flex vertical gap={14} aria-busy="true" aria-label="Loading Peko Postpaid">
        <Flex align="center" gap={10}>
            <Bone width={40} height={40} radius={12} />
            <Bone width={137} height={16} />
        </Flex>
        <Bone width={188} height={24} />
        <Bone height={8} />
        <Bone height={64} />
        <Bone width={239} height={12} />
    </Flex>
);

type PostpaidDashboardCardProps = {
    slot: 'side' | 'main';
    className?: string;
};

const PostpaidDashboardCard = ({ slot, className = '' }: PostpaidDashboardCardProps) => {
    const { xl } = Grid.useBreakpoint();
    const { status, summary } = usePostpaidSummary();
    const { id, subCorporateId } = useAppSelector(state => state.reducer.auth);
    const sessionKey = sessionKeyOf({ id, subCorporateId });
    const [hiddenFor, setHiddenFor] = useState<string | null>(null);
    const [payMonth, setPayMonth] = useState<string | null>(null);

    if ((slot === 'side') !== Boolean(xl)) return null;

    const outer = `${slot === 'main' ? 'max-w-[640px]' : ''} ${className}`;

    if (!summary) {
        if (status === 'error') {
            return (
                <Flex align="center" gap={12} className={`${PLAIN_FRAME} ${outer}`}>
                    <SummaryIconTile />
                    <Typography.Text className="flex-1 text-inkSoft">
                        We couldn’t load Peko Postpaid.
                    </Typography.Text>
                    <Button
                        color="primary"
                        variant="link"
                        size="small"
                        icon={<ReloadOutlined />}
                        onClick={() => refreshPostpaidSummary()}
                        className="gap-1 px-1 font-medium"
                    >
                        Retry
                    </Button>
                </Flex>
            );
        }
        return (
            <Flex vertical className={`${PLAIN_FRAME} ${outer}`}>
                <LoadingBody />
            </Flex>
        );
    }

    const promo = summary.state === 'notApplied';
    const promoHidden = hiddenFor === sessionKey || isPromoHidden(sessionKey);
    if (summary.state === 'hidden' || (promo && (!POSTPAID_PROMO_ENABLED || promoHidden)))
        return null;

    const hide = () => {
        hidePromo(sessionKey);
        setHiddenFor(sessionKey);
    };

    return (
        <>
            <Flex vertical className={`${promo ? PROMO_FRAME : PLAIN_FRAME} ${outer}`}>
                <PostpaidSummaryContent
                    summary={summary}
                    variant="card"
                    onHide={hide}
                    onPay={bill => setPayMonth(bill.billMonth)}
                />
            </Flex>
            <SummaryPayModal billMonth={payMonth} onClose={() => setPayMonth(null)} />
        </>
    );
};

export default PostpaidDashboardCard;
