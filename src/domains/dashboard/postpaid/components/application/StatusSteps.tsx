import { ProgressSteps } from '@components/molecular/postpaidUi';

import { ApplicationStage } from '../../types';
import { STAGE_STEPS, formatDate, stageIndexOf } from '../../utils/applicationMeta';

type StatusStepsProps = {
    stage: ApplicationStage;
    submittedAt?: string | null;
    rejected?: boolean;
};

const StatusSteps = ({ stage, submittedAt, rejected = false }: StatusStepsProps) => {
    const current = stageIndexOf(stage);
    const approvalIndex = STAGE_STEPS.findIndex(step => step.key === 'approval');
    return (
        <ProgressSteps
            current={current < 0 ? 0 : current}
            failed={rejected ? approvalIndex : undefined}
            items={STAGE_STEPS.map(step => ({
                key: step.key,
                title: step.title,
                description:
                    step.key === 'submitted' && submittedAt ? formatDate(submittedAt) : undefined,
            }))}
        />
    );
};

export default StatusSteps;
