import { Progress } from 'antd';

import whitelabel from '@src/whitelabel';

import { SUMMARY_COLORS } from '../../utils/summaryMeta';

type UsageBarProps = {
    barWidth: number;
    near: boolean;
    thin?: boolean;
    ariaLabel?: string;
    valueNow?: number;
};

const UsageBar = ({ barWidth, near, thin = false, ariaLabel, valueNow }: UsageBarProps) => {
    const a11y = ariaLabel
        ? { 'aria-label': ariaLabel, 'aria-valuenow': valueNow }
        : { 'aria-hidden': true };
    return (
        <Progress
            percent={barWidth}
            showInfo={false}
            size={{ height: thin ? 3 : 8 }}
            strokeColor={near ? SUMMARY_COLORS.near : whitelabel.colors.primary}
            trailColor={SUMMARY_COLORS.track}
            className="m-0 flex w-full"
            {...a11y}
        />
    );
};

export default UsageBar;
