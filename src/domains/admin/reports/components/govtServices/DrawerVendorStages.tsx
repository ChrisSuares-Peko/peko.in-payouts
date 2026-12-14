import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { Flex, Tag, Timeline, Typography } from 'antd';

import { formattedDateOnly, formattedTime } from '@utils/dateFormat';

import { VENDOR_STAGE_LABELS } from './constants';
import { GSV2AdminApplication, GSV2VendorStage } from '../../api/governmentServicesApplicationV2';

const { Text } = Typography;

const STAGE_ICON: Record<string, React.ReactNode> = {
    done: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
    failed: <CloseCircleOutlined style={{ color: '#ff4d4f' }} />,
};
const STAGE_TAG_COLOR: Record<string, string> = { done: 'green', failed: 'red' };

// Shown in the order they happen; unknown/future stages keep their position at the end.
const STAGE_ORDER = Object.keys(VENDOR_STAGE_LABELS);
const stageRank = (key: string) => {
    const i = STAGE_ORDER.indexOf(key);
    return i === -1 ? STAGE_ORDER.length : i;
};

type Results = Record<string, { status?: string; error?: string }>;

const metaLines = (stage: string, meta?: Record<string, unknown>): string[] => {
    if (!meta) return [];
    if (stage === 'documents') {
        return Object.entries((meta.results as Results) ?? {}).map(
            ([doc, r]) => `${doc}: ${r.status ?? '-'}${r.error ? ` — ${r.error}` : ''}`
        );
    }
    const labels: Record<string, string> = {
        gid: 'GID',
        applicationId: 'Business application ID',
        corporateTxnId: 'Transaction ID',
        engagementId: 'Engagement ID',
        resultId: 'Result ID',
        count: 'Count',
    };
    return Object.entries(meta)
        .filter(([key, value]) => labels[key] && value != null && value !== '')
        .map(([key, value]) => `${labels[key]}: ${String(value)}`);
};

// Applications from before stage tracking: what the row's own columns already prove happened.
const inferStages = (a: GSV2AdminApplication): Record<string, GSV2VendorStage> => {
    const stages: Record<string, GSV2VendorStage> = {};
    if (a.vendorGid) stages.lead = { status: 'done', at: a.createdAt };
    if (a.applicationId) stages.business = { status: 'done', at: a.createdAt };
    if (a.paymentStatus === 'COMPLETED')
        stages.payment = { status: 'done', at: a.paidAt ?? undefined };
    if (a.vendorEngagementId) stages.engagement = { status: 'done', at: a.paidAt ?? undefined };
    if (a.status === 'COMPLETED')
        stages.filing = { status: 'done', at: a.completedAt ?? undefined };
    return stages;
};

const DrawerVendorStages = ({ application }: { application: GSV2AdminApplication }) => {
    const recorded = application.vendorStages ?? {};
    const isInferred = Object.keys(recorded).length === 0;
    const stages = Object.entries(isInferred ? inferStages(application) : recorded).sort(
        ([a], [b]) => stageRank(a) - stageRank(b)
    );
    if (!stages.length) return <Text type="secondary">No vendor activity yet.</Text>;

    return (
        <Flex vertical gap={12}>
            {isInferred && (
                <Text type="secondary" className="text-xs">
                    Inferred from the application — it was created before vendor stages were
                    recorded.
                </Text>
            )}
            <Timeline
                items={stages.map(([stage, info]) => ({
                    dot: STAGE_ICON[info.status] ?? STAGE_ICON.done,
                    children: (
                        <Flex vertical gap={2}>
                            <Flex align="center" gap={8}>
                                <Text strong>{VENDOR_STAGE_LABELS[stage] ?? stage}</Text>
                                <Tag color={STAGE_TAG_COLOR[info.status] ?? 'default'}>
                                    {info.status}
                                </Tag>
                            </Flex>
                            {info.error && <Text type="danger">{info.error}</Text>}
                            {metaLines(stage, info.meta).map(line => (
                                <Text key={line} type="secondary" className="text-xs">
                                    {line}
                                </Text>
                            ))}
                            {info.at && (
                                <Text type="secondary" className="text-xs">
                                    {formattedDateOnly(new Date(info.at))}{' '}
                                    {formattedTime(new Date(info.at))}
                                </Text>
                            )}
                        </Flex>
                    ),
                }))}
            />
        </Flex>
    );
};

export default DrawerVendorStages;
