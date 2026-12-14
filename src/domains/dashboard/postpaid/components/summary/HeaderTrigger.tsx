import { ComponentProps, forwardRef } from 'react';

import { Badge, Button, Flex, Skeleton, Typography } from 'antd';

import whitelabel from '@src/whitelabel';

import UsageBar from './UsageBar';
import pekoPostpaidIcon from '../../assets/pekoPostpaid.svg';
import { PostpaidSummary } from '../../types';
import { formatMoney } from '../../utils/applicationMeta';
import { SUMMARY_COLORS, headerAriaLabel, needsAttention, usage } from '../../utils/summaryMeta';

type Dot = 'amber' | 'green' | 'red' | null;

type HeaderView = {
    value: string;
    valueClass: string;
    dot: Dot;
    bar?: { barWidth: number; near: boolean };
};

export const headerViewOf = (summary: PostpaidSummary): HeaderView | null => {
    switch (summary.state) {
        case 'draft':
            return { value: 'Finish applying', valueClass: 'text-brandColor', dot: null };
        case 'inReview':
            return { value: 'In review', valueClass: 'text-statusInfoText', dot: null };
        case 'infoNeeded':
            return { value: 'Action needed', valueClass: 'text-statusWarningText', dot: 'amber' };
        case 'approved':
            return {
                value: `${formatMoney(summary.offer?.creditLimit)} ready`,
                valueClass: 'text-statusSuccessText',
                dot: 'green',
            };
        case 'active': {
            if (!summary.account) return null;
            const { barWidth, near } = usage(summary.account);
            return {
                value: formatMoney(summary.account.available),
                valueClass: '',
                dot: needsAttention(summary) ? 'amber' : null,
                bar: { barWidth, near },
            };
        }
        case 'paused':
            return { value: 'Paused', valueClass: 'text-brandColor', dot: 'red' };
        default:
            return null;
    }
};

const DOT_COLORS: Record<Exclude<Dot, null>, string> = {
    amber: SUMMARY_COLORS.amber,
    green: SUMMARY_COLORS.green,
    red: whitelabel.colors.primary,
};

const StateDot = ({ dot }: { dot: Exclude<Dot, null> }) => (
    <Badge aria-hidden color={DOT_COLORS[dot]} className="flex" />
);

const LoadingBar = ({ width, height }: { width: number; height: number }) => (
    <Skeleton.Button
        active
        className="flex leading-[0]"
        style={{ width, minWidth: width, height, borderRadius: 4 }}
    />
);

export const HeaderLoading = () => (
    <Flex
        vertical
        align="center"
        justify="center"
        gap={4}
        role="status"
        aria-busy="true"
        aria-label="Loading Peko Postpaid"
        className="min-w-[92px]"
    >
        <LoadingBar width={52} height={10} />
        <LoadingBar width={76} height={14} />
    </Flex>
);

type HeaderTriggerProps = ComponentProps<typeof Button> & {
    summary: PostpaidSummary;
    open: boolean;
    showLabel: boolean;
};

const HeaderTrigger = forwardRef<HTMLButtonElement, HeaderTriggerProps>(
    ({ summary, open, showLabel, ...rest }, ref) => {
        const a11y = {
            'aria-haspopup': 'dialog' as const,
            'aria-expanded': open,
            'aria-label': headerAriaLabel(summary),
        };
        if (summary.state === 'notApplied') {
            return (
                <Button
                    ref={ref}
                    type="text"
                    {...rest}
                    {...a11y}
                    className="h-9 rounded-full border border-solid border-brandBorder bg-bgLightPink py-0 pl-1 pr-1.5"
                >
                    <Flex align="center" gap={8}>
                        <Flex
                            align="center"
                            justify="center"
                            className="h-7 w-7 rounded-full bg-white"
                        >
                            <img src={pekoPostpaidIcon} alt="" className="h-6 w-6" />
                        </Flex>
                        <Typography.Text className="text-sm font-medium text-brandColor">
                            Get Postpaid
                        </Typography.Text>
                        <Typography.Text className="rounded-full bg-brandColor px-2 text-xs font-medium leading-5 text-white">
                            New
                        </Typography.Text>
                    </Flex>
                </Button>
            );
        }
        const view = headerViewOf(summary);
        if (!view) return null;
        return (
            <Button
                ref={ref}
                type="text"
                {...rest}
                {...a11y}
                className="h-auto max-h-12 min-w-[92px] rounded-lg px-2 py-0"
                style={open ? { backgroundColor: SUMMARY_COLORS.triggerOpen } : undefined}
            >
                <Flex vertical align="center" justify="center" className="w-full">
                    {showLabel && (
                        <Flex align="center" gap={4}>
                            <Typography.Text className="text-xs">Postpaid</Typography.Text>
                            {view.dot && <StateDot dot={view.dot} />}
                        </Flex>
                    )}
                    <Typography.Text
                        className={`whitespace-nowrap text-sm font-semibold ${view.valueClass}`}
                    >
                        {view.value}
                    </Typography.Text>
                    {view.bar && (
                        <Flex className="mt-0.5 w-full">
                            <UsageBar barWidth={view.bar.barWidth} near={view.bar.near} thin />
                        </Flex>
                    )}
                </Flex>
            </Button>
        );
    }
);

HeaderTrigger.displayName = 'HeaderTrigger';

export default HeaderTrigger;
