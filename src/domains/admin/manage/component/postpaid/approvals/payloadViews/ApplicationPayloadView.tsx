import { Descriptions, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { PayloadViewProps } from './types';
import usePostpaidApplication from '../../../../hooks/postpaid/usePostpaidApplication';
import { corporateLabel } from '../../../../utils/postpaid/corporate';
import { formatMoney } from '../../../../utils/postpaid/money';
import { EFFECT_META } from '../../../../utils/postpaid/ruleEngineForm';
import { applicationDetailPath } from '../../applications/statusMeta';

const text = (value: unknown) => (value === undefined || value === null ? '–' : String(value));

const ApplicationPayloadView = ({ row }: PayloadViewProps) => {
    const data = row.payload ?? {};
    const applicationId = data.applicationId ? String(data.applicationId) : null;
    const { detail } = usePostpaidApplication(applicationId);
    const rules = detail?.latestAssessment?.appliedRules ?? [];

    return (
        <Descriptions bordered size="small" column={1} className="rounded-xl">
            <Descriptions.Item label="Corporate">
                {corporateLabel(detail?.corporate, text(data.corporateId))}
            </Descriptions.Item>
            <Descriptions.Item label="Application">
                {applicationId ? (
                    <Link
                        to={applicationDetailPath(applicationId)}
                        className="text-sm font-medium text-brandColor"
                    >
                        Open application PPA-{applicationId}
                    </Link>
                ) : (
                    '–'
                )}
            </Descriptions.Item>
            <Descriptions.Item label="Limit">
                <Typography.Text className="text-sm font-medium text-textHeadings">
                    {formatMoney(data.creditLimit as number)}
                </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Score">{text(data.score)}</Descriptions.Item>
            <Descriptions.Item label="Tier">{text(data.tier)}</Descriptions.Item>
            <Descriptions.Item label="Rule engine">
                Engine #{text(data.ruleEngineId)} v{text(data.ruleEngineVersion)}
            </Descriptions.Item>
            <Descriptions.Item label="Applied rules">
                {rules.length
                    ? rules
                          .map(rule => `${rule.label} (${EFFECT_META[rule.effect].label})`)
                          .join(', ')
                    : 'None'}
            </Descriptions.Item>
        </Descriptions>
    );
};

export default ApplicationPayloadView;
