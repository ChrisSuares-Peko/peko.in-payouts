import React from 'react';

import { Alert, Button, Flex, Skeleton } from 'antd';

import { InfoTip, LeaveCardGrid } from './LeaveOverviewCards';
import { BANNERS, TIPS } from './leaveText';
import RecentActivityTable from './RecentActivityTable';
import { LeaveActivityItem, LeaveOverview } from '../../types';

// ESS → Leave → Overview: banners (probation, leaving date), the balance cards with Upcoming
// leave and Next public holiday, and Recent activity.

type Props = {
    overview: LeaveOverview | null;
    activity: LeaveActivityItem[];
    loading: boolean;
    failed: boolean;
    onRetry: () => void;
    onApplyType: (typeId: string) => void;
    onViewDetails: (typeId: string) => void;
    onSeeRequests: () => void;
    onSeeHolidays: () => void;
    onOpenRequest: (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', id: string) => void;
};

const Banner = ({ text, tip, label }: { text: string; tip: string; label: string }) => (
    <Alert
        type="info"
        message={
            <Flex align="center" gap={6}>
                <span>{text}</span>
                <InfoTip title={tip} label={label} />
            </Flex>
        }
    />
);

const LeaveOverviewTab = ({
    overview,
    activity,
    loading,
    failed,
    onRetry,
    onApplyType,
    onViewDetails,
    onSeeRequests,
    onSeeHolidays,
    onOpenRequest,
}: Props) => {
    if (failed && !overview) {
        return (
            <Alert
                type="error"
                message="Your leave couldn’t be loaded."
                action={
                    <Button size="small" onClick={onRetry}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!overview) return <Skeleton active paragraph={{ rows: 6 }} />;

    return (
        <Flex vertical gap={24} className="w-full min-w-0">
            {(overview.employee.onProbation || overview.employee.lastWorkingDay) && (
                <Flex vertical gap={8}>
                    {overview.employee.onProbation && (
                        <Banner
                            text={BANNERS.probation}
                            tip={TIPS.probation}
                            label="About probation"
                        />
                    )}
                    {overview.employee.lastWorkingDay && (
                        <Banner
                            text={BANNERS.leaving(overview.employee.lastWorkingDay)}
                            tip={TIPS.leaving}
                            label="About leaving"
                        />
                    )}
                </Flex>
            )}
            <LeaveCardGrid
                overview={overview}
                onApplyEvent={onApplyType}
                onViewDetails={onViewDetails}
                onSeeRequests={onSeeRequests}
                onSeeHolidays={onSeeHolidays}
                onOpenRequest={leaveId => onOpenRequest('LEAVE', leaveId)}
            />
            <RecentActivityTable activity={activity} loading={loading} onOpen={onOpenRequest} />
        </Flex>
    );
};

export default LeaveOverviewTab;
