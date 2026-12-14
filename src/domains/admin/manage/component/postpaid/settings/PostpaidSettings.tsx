import { SettingOutlined } from '@ant-design/icons';
import { Alert, Button, Col, Flex, Form, Row, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import { useAppSelector } from '@src/hooks/store';

import BillRunPreview from './BillRunPreview';
import PendingSettingsCard from './PendingSettingsCard';
import SettingsFormFields from './SettingsFormFields';
import YourChangesCard from './YourChangesCard';
import usePendingSettingsChange from '../../../hooks/postpaid/usePendingSettingsChange';
import usePostpaidSettings from '../../../hooks/postpaid/usePostpaidSettings';
import useUpdatePostpaidSettings from '../../../hooks/postpaid/useUpdatePostpaidSettings';
import postpaidSettingsSchema from '../../../schema/postpaid/postpaidSettingsSchema';
import { PostpaidSettingsFormValues } from '../../../types/postpaid/settings';
import {
    settingsChangesLine,
    settingsDiff,
    settingsValuesOf,
} from '../../../utils/postpaid/approvalDiff';
import { toSettingsFormValues } from '../../../utils/postpaid/settingsForm';
import PendingChangeBanner from '../common/PendingChangeBanner';

const { Title, Text } = Typography;

const PostpaidSettings = () => {
    const sessionUsername = useAppSelector(state => state.reducer.auth.username);
    const { settings, pendingApprovalId, isLoading, loadFailed, refetch } = usePostpaidSettings();
    const { saveSettings, isSaving } = useUpdatePostpaidSettings({ onSaved: refetch });
    const pending = usePendingSettingsChange(pendingApprovalId);
    const isLocked = pendingApprovalId !== null;
    const pendingRows = pending ? settingsDiff(settings, settingsValuesOf(pending.payload)) : [];

    const handleSubmit = async (values: PostpaidSettingsFormValues) => {
        await saveSettings(values);
    };

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex align="center" justify="center" className="size-10 rounded-xl bg-bgIconCard">
                    <SettingOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Title level={4} className="!mb-0">
                        Settings
                    </Title>
                    <Text className="text-sm text-textBody">
                        Billing, the bank transfer account, overdue rules, eligible services,
                        service limits and the approval limit for every Postpaid account. Changes
                        apply after another admin approves them.
                    </Text>
                </Flex>
            </Flex>

            {isLocked && pendingApprovalId && (
                <PendingChangeBanner
                    kind="settings"
                    approvalId={pendingApprovalId}
                    summary={pending ? settingsChangesLine(pendingRows) : null}
                    requestedBy={pending?.requestedBy}
                    requestedByName={pending?.requestedByName}
                    requestedAt={pending?.createdAt}
                    isMine={
                        pending ? String(pending.requestedBy) === String(sessionUsername) : false
                    }
                />
            )}
            {!settings && !isLoading && !loadFailed && (
                <Alert
                    type="info"
                    showIcon
                    className="rounded-xl"
                    message="Postpaid is not configured yet"
                    description="Fill in the settings and send them for approval. Postpaid stays unavailable to corporates until the first approval."
                />
            )}
            {isLoading && !settings && <Skeleton active title={false} paragraph={{ rows: 6 }} />}
            {loadFailed && (
                <Flex
                    vertical
                    align="center"
                    gap={12}
                    className="rounded-xl border border-dashed border-borderCard py-8"
                >
                    <Text className="text-sm text-textBody">
                        The Postpaid settings could not be loaded.
                    </Text>
                    <Button onClick={refetch}>Try again</Button>
                </Flex>
            )}
            {!loadFailed && (!isLoading || settings) && (
                <Formik
                    initialValues={toSettingsFormValues(settings)}
                    validationSchema={postpaidSettingsSchema}
                    enableReinitialize
                    onSubmit={handleSubmit}
                >
                    <Form component={false} layout="vertical">
                        <Row gutter={[20, 20]}>
                            <Col xs={24} xl={16}>
                                <SettingsFormFields isDisabled={isLocked || isSaving} />
                            </Col>
                            <Col xs={24} xl={8}>
                                <Flex vertical gap={16}>
                                    {isLocked ? (
                                        <PendingSettingsCard rows={pendingRows} />
                                    ) : (
                                        <YourChangesCard isSaving={isSaving} />
                                    )}
                                    <BillRunPreview />
                                </Flex>
                            </Col>
                        </Row>
                    </Form>
                </Formik>
            )}
        </Flex>
    );
};

export default PostpaidSettings;
