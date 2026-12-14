import { Flex } from 'antd';

import { useAppSelector } from '@src/hooks/store';

import HeroCard from './HeroCard';
import HowItWorks from './HowItWorks';
import PlanCard from './PlanCard';
import { useLockedPlanCard } from '../../hooks/useLockedPlanCard';
import { LockedCopy, REPORTS_LOCKED_COPY } from '../../utils/copy';

const LockedState = ({ copy = REPORTS_LOCKED_COPY }: { copy?: LockedCopy }) => {
    const { user } = useAppSelector(state => state.reducer.user);
    const { plan, isLoading } = useLockedPlanCard();
    return (
        <Flex vertical gap={24} className="mt-2">
            <HeroCard copy={copy} />
            <HowItWorks steps={copy.steps} />

            <PlanCard
                plan={plan}
                isLoading={isLoading}
                currentPlanName={user?.activeGroupPackageName || 'Peko Free'}
            />
        </Flex>
    );
};

export default LockedState;
