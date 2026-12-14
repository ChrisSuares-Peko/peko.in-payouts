import StatCard from '@domains/dashboard/corporateCards/components/common/StatCard';
import StatCardSkeleton from '@domains/dashboard/corporateCards/components/common/StatCardSkeleton';
import { cn } from '@domains/dashboard/corporateCards/utils/cn';
import { StatItem } from '@domains/dashboard/corporateCards/utils/types';

interface StatGridProps {
    stats: StatItem[];
    isLoading: boolean;
    columns?: 3 | 4;
}

const StatGrid = ({ stats, isLoading, columns = 4 }: StatGridProps) => (
    <div
        className={cn(
            'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:gap-5',
            columns === 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
        )}
    >
        {isLoading
            ? Array.from({ length: columns }, (_, index) => <StatCardSkeleton key={index} />)
            : stats.map(stat => <StatCard key={stat.key} stat={stat} />)}
    </div>
);

export default StatGrid;
