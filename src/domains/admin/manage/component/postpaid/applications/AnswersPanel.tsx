import { useMemo } from 'react';

import { ReviewSummaryBody } from '@components/molecular/postpaidForm/ReviewSummary';
import { FormValues } from '@components/molecular/postpaidForm/types';
import { StatusTag } from '@components/molecular/statusTag';

import ReviewCard from './ReviewCard';
import { PostpaidApplicationDetail } from '../../../types/postpaid/applications';
import { plural, scoredFieldKeys } from '../../../utils/postpaid/applicationReview';

type AnswersPanelProps = {
    detail: PostpaidApplicationDetail;
};

const hasAnswer = (value: unknown) =>
    value !== null &&
    value !== undefined &&
    value !== '' &&
    !(Array.isArray(value) && !value.length);

const AnswersPanel = ({ detail }: AnswersPanelProps) => {
    const scored = useMemo(() => scoredFieldKeys(detail.assessments[0]), [detail.assessments]);
    const answered = useMemo(
        () => detail.form.fields.filter(field => hasAnswer(detail.answers[field.key])).length,
        [detail.form.fields, detail.answers]
    );

    return (
        <ReviewCard
            title="Answers"
            subtitle="“Scored” marks the answers the rule engine uses."
            extra={<StatusTag tone="muted" dot={false} label={plural(answered, 'answer')} />}
        >
            <ReviewSummaryBody
                definition={detail.form}
                values={detail.answers as FormValues}
                showDocuments={false}
                labelExtra={key =>
                    scored.has(key) ? (
                        <StatusTag tone="info" dot={false} label="Scored" className="!h-5 !px-2" />
                    ) : null
                }
            />
        </ReviewCard>
    );
};

export default AnswersPanel;
