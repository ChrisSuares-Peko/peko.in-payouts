import { Button, Flex, Skeleton, Typography } from 'antd';

import { kybStatusMeta } from './statusMeta';
import { PaymentLinksKybStatus, PaymentLinksKybSummary } from '../../types/paymentLinksKyb';

interface PaymentLinksKybOverviewProps {
    summary: PaymentLinksKybSummary | null;
    loading: boolean;
    activeStatus: PaymentLinksKybStatus | '';
    onSelectStatus: (status: PaymentLinksKybStatus | '') => void;
}

const PaymentLinksKybOverview = ({
    summary,
    loading,
    activeStatus,
    onSelectStatus,
}: PaymentLinksKybOverviewProps) => {
    if (!summary) {
        return loading ? <Skeleton.Button active block style={{ height: 96 }} /> : null;
    }

    return (
        <Flex wrap gap={16}>
            {(Object.keys(summary) as PaymentLinksKybStatus[]).map(status => {
                const meta = kybStatusMeta(status);
                const isActive = activeStatus === status;
                return (
                    <Button
                        key={status}
                        type="text"
                        aria-pressed={isActive}
                        onClick={() => onSelectStatus(isActive ? '' : status)}
                        className="!h-auto min-w-[150px] flex-1 !rounded-2xl !px-5 !py-4 !text-left"
                        style={{
                            backgroundColor: meta.bg,
                            boxShadow: isActive ? `0 0 0 2px ${meta.color}` : undefined,
                        }}
                    >
                        <Flex vertical gap={2} align="start">
                            <Typography.Text className="text-sm text-textBody">
                                {meta.label}
                            </Typography.Text>
                            <Typography.Text className="text-2xl font-semibold text-textHeadings">
                                {summary[status] ?? 0}
                            </Typography.Text>
                            <Typography.Text className="text-xs text-textGreyLight">
                                {meta.caption}
                            </Typography.Text>
                        </Flex>
                    </Button>
                );
            })}
        </Flex>
    );
};

export default PaymentLinksKybOverview;
