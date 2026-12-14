import { Button, Flex, Skeleton, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import { LockedPlan } from '../../types';
import { money } from '../../utils/format';

const { Text } = Typography;

interface PlanCardProps {
    plan: LockedPlan | null;
    isLoading: boolean;
    currentPlanName: string;
}

const PlanCard = ({ plan, isLoading, currentPlanName }: PlanCardProps) => {
    const navigate = useNavigate();
    if (isLoading)
        return <Skeleton active paragraph={{ rows: 2 }} className="rounded-2xl bg-white p-6" />;
    if (!plan) return null;
    const benefits = plan.serviceList?.trim()
        ? `Accounting Export plus ${plan.serviceList.trim()}.`
        : 'Accounting Export and everything in your plan today.';
    return (
        <section className="flex flex-wrap items-center gap-6 rounded-2xl bg-bgLightPink p-6">
            <Flex vertical gap={4} className="flex-[1_1_320px]">
                <Text className="text-textBody">Available on</Text>
                <Text className="text-xl font-semibold text-textHeadings">{plan.packageName}</Text>
                <Text className="text-textBody">
                    {benefits} You&apos;re on {currentPlanName} today.
                </Text>
            </Flex>
            <Flex vertical>
                <Text className="text-textBody">Price</Text>
                <span className="flex items-baseline gap-1">
                    <Text className="text-2xl text-textHeadings">{money(plan.monthlyPrice)}</Text>
                    <Text className="text-textBody">/ month</Text>
                </span>
            </Flex>
            <Button
                type="primary"
                danger
                size="large"

                onClick={() => navigate(paths.dashboard.plans)}
            >
                Upgrade plan
            </Button>
        </section>
    );
};

export default PlanCard;
