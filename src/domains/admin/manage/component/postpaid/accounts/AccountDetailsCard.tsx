import { Descriptions, Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { paths } from '@routes/paths';
import { formatShortDate, formatShortDateTime } from '@utils/dateFormat';

import { PostpaidAccountDetail } from '../../../types/postpaid/accounts';
import ReviewCard from '../applications/ReviewCard';
import { applicationDetailPath } from '../applications/statusMeta';

const AccountDetailsCard = ({ detail }: { detail: PostpaidAccountDetail }) => {
    const contact = [detail.corporate?.contactPersonName].filter(Boolean).join(', ');
    const reach = [detail.corporate?.email, detail.corporate?.mobileNo].filter(Boolean).join(' · ');
    return (
        <ReviewCard title="Details" className="h-full">
            <Descriptions size="small" column={1} colon={false}>
                <Descriptions.Item label="Score and tier">
                    {detail.score ?? '–'} · {detail.tier ?? '–'}
                </Descriptions.Item>
                <Descriptions.Item label="Rule engine">
                    <Link
                        to={`${paths.systemUser.postpaid}/${paths.postpaidAdmin.ruleEngines}/${detail.ruleEngineId}`}
                        className="text-sm font-medium text-brandColor"
                    >
                        Engine #{detail.ruleEngineId}
                    </Link>
                </Descriptions.Item>
                <Descriptions.Item label="Application">
                    {detail.applicationId ? (
                        <Link
                            to={applicationDetailPath(detail.applicationId)}
                            className="text-sm font-medium text-brandColor"
                        >
                            PPA-{detail.applicationId}
                        </Link>
                    ) : (
                        '–'
                    )}
                </Descriptions.Item>
                <Descriptions.Item label="Active since">
                    {formatShortDate(detail.createdAt)}
                </Descriptions.Item>
                <Descriptions.Item label="Contact">{contact || '–'}</Descriptions.Item>
                <Descriptions.Item label="Email and mobile">{reach || '–'}</Descriptions.Item>
                <Descriptions.Item label="Agreement accepted">
                    {detail.acceptance ? (
                        <Flex vertical gap={0}>
                            <Typography.Text className="text-sm">
                                {formatShortDateTime(detail.acceptance.acceptedAt)}
                                {detail.acceptance.ip ? ` from ${detail.acceptance.ip}` : ''}
                            </Typography.Text>
                            {detail.acceptance.userAgent && (
                                <Typography.Text className="text-xs text-muted">
                                    {detail.acceptance.userAgent}
                                </Typography.Text>
                            )}
                            {detail.acceptance.agreementSha256 && (
                                <Typography.Text
                                    copyable={{ text: detail.acceptance.agreementSha256 }}
                                    className="text-xs text-muted"
                                >
                                    Document fingerprint{' '}
                                    {detail.acceptance.agreementSha256.slice(0, 12)}
                                </Typography.Text>
                            )}
                        </Flex>
                    ) : (
                        '–'
                    )}
                </Descriptions.Item>
            </Descriptions>
        </ReviewCard>
    );
};

export default AccountDetailsCard;
