import { ReactNode } from 'react';

import {
    PageHeader,
    ProgressSteps,
    SectionCard,
    StatusTag,
} from '@components/molecular/postpaidUi';

import { ApplyStep } from '../../types';
import { APPLY_STEPS, formatDateTime } from '../../utils/applicationMeta';
import PostpaidPage from '../common/PostpaidPage';

type ApplyFrameProps = {
    step: ApplyStep;
    draftSavedAt?: string | null;
    children: ReactNode;
};

const ApplyFrame = ({ step, draftSavedAt, children }: ApplyFrameProps) => (
    <PostpaidPage width="narrow">
        <PageHeader
            title="Apply for Peko Postpaid"
            tags={<StatusTag tone="neutral" label="Draft" />}
            meta={draftSavedAt ? `Draft saved ${formatDateTime(draftSavedAt)}` : undefined}
        />
        <SectionCard>
            <ProgressSteps
                current={APPLY_STEPS.findIndex(item => item.key === step)}
                items={APPLY_STEPS.map(item => ({
                    key: item.key,
                    title: item.title,
                    description: item.description,
                }))}
            />
        </SectionCard>
        {children}
    </PostpaidPage>
);

export default ApplyFrame;
