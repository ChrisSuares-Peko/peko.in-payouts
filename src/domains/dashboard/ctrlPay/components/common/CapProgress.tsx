import { Typography } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';
import { utilisationPercent } from '@domains/dashboard/corporateCards/utils/helpers';

import { WALLET_CAP } from '../../utils/constants';
import { formatInr } from '../../utils/format';

const { Text } = Typography;

interface CapProgressProps {
    balance: number;
    label?: string;
    barClassName?: string;
}

const CapProgress = ({ balance, label = 'RBI cap', barClassName = 'h-2' }: CapProgressProps) => {
    const percent = utilisationPercent(balance, WALLET_CAP);
    return (
        <div className="flex flex-col gap-1.5">
            <div
                role="progressbar"
                aria-label="Wallet balance against the cap"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className={cn('w-full overflow-hidden rounded-full bg-listBg', barClassName)}
            >
                <div
                    className="h-full rounded-full bg-textLightRed"
                    style={{ width: `${percent}%` }}
                />
            </div>
            <Text className="text-xs text-textGreyLight">
                {percent}% of the {formatInr(WALLET_CAP)} {label}
            </Text>
        </div>
    );
};

export default CapProgress;
