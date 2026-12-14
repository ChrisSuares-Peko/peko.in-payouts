import { ComponentType } from 'react';

import { Descriptions, Typography } from 'antd';

import ApplicationPayloadView from './payloadViews/ApplicationPayloadView';
import FormPayloadView from './payloadViews/FormPayloadView';
import LimitChangePayloadView from './payloadViews/LimitChangePayloadView';
import PaymentPayloadView from './payloadViews/PaymentPayloadView';
import RuleEnginePayloadView from './payloadViews/RuleEnginePayloadView';
import SettingsPayloadView from './payloadViews/SettingsPayloadView';
import { PayloadViewProps } from './payloadViews/types';
import { PostpaidApprovalType } from '../../../types/postpaid/approvals';

const GenericPayloadView = ({ row }: Pick<PayloadViewProps, 'row'>) => {
    const entries = Object.entries(row.payload ?? {});
    if (!entries.length) {
        return (
            <Typography.Text className="text-sm text-muted">
                This change carries no details.
            </Typography.Text>
        );
    }
    return (
        <Descriptions bordered size="small" column={1} className="rounded-xl">
            {entries.map(([key, value]) => (
                <Descriptions.Item key={key} label={key}>
                    <Typography.Text className="break-all text-sm text-textHeadings">
                        {typeof value === 'string' ? value : JSON.stringify(value)}
                    </Typography.Text>
                </Descriptions.Item>
            ))}
        </Descriptions>
    );
};

const VIEWS: Partial<Record<PostpaidApprovalType, ComponentType<PayloadViewProps>>> = {
    settings: SettingsPayloadView,
    ruleEngine: RuleEnginePayloadView,
    onboardingForm: FormPayloadView,
    application: ApplicationPayloadView,
    limitChange: LimitChangePayloadView,
    paymentVerification: PaymentPayloadView,
    paymentReversal: PaymentPayloadView,
};

const ApprovalPayload = ({ row, settings }: PayloadViewProps) => {
    const View = VIEWS[row.type] ?? GenericPayloadView;
    return <View row={row} settings={settings} />;
};

export default ApprovalPayload;
