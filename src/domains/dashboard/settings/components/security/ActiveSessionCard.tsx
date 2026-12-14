import { useState } from 'react';

import { DesktopOutlined, MobileOutlined } from '@ant-design/icons';
import { Button, Flex, Tag, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { formattedDateTime } from '@utils/dateFormat';

import { ActiveSession } from '../../types/activeSessions';

interface ActiveSessionCardProps {
    session: ActiveSession;
    onRevoke: (id: string) => Promise<void>;
    isLoading: boolean;
}

const sessionTime = ({ loginAt, lastRefreshedAt }: ActiveSession) => {
    if (loginAt) return `Signed in ${formattedDateTime(new Date(loginAt))}`;
    if (lastRefreshedAt) return `Last active ${formattedDateTime(new Date(lastRefreshedAt))}`;
    return '';
};

const ActiveSessionCard = ({ session, onRevoke, isLoading }: ActiveSessionCardProps) => {
    const [openConfirmationModal, setOpenConfirmationModal] = useState(false);

    const deviceName = [session.browser, session.os].filter(Boolean).join(' on ') || session.device;
    const isMobile = session.device !== 'Desktop';

    return (
        <Flex vertical className="w-full p-5 border border-gray-200 border-solid rounded-2xl">
            <Flex justify="space-between" align="center" gap={12}>
                <Flex align="center" gap={12} className="min-w-0">
                    <Flex
                        align="center"
                        justify="center"
                        className="h-10 w-10 flex-shrink-0 rounded-lg bg-bgGrayF9 text-lg text-textGray"
                    >
                        {isMobile ? <MobileOutlined /> : <DesktopOutlined />}
                    </Flex>

                    <Flex vertical gap={4} className="min-w-0">
                        <Flex align="center" wrap="wrap" gap={8}>
                            <Typography.Text className="text-base font-medium">
                                {deviceName}
                            </Typography.Text>
                            {session.isCurrent && (
                                <Tag
                                    bordered={false}
                                    className="!m-0 !rounded-full !bg-bgGrayF9 px-3 py-1 text-xs !text-brandColor"
                                >
                                    This device
                                </Tag>
                            )}
                            {session.userType === 'subUser' && (
                                <Tag
                                    bordered={false}
                                    className="!m-0 max-w-full !whitespace-normal break-words !rounded-2xl !bg-bgGrayF9 px-3 py-1 text-xs !text-textDarkGray"
                                >
                                    Sub user{session.userName ? `: ${session.userName}` : ''}
                                </Tag>
                            )}
                        </Flex>
                        <Typography.Text className="text-xs text-textGray">
                            {[
                                session.device,
                                session.ip && `IP ${session.ip}`,
                                sessionTime(session),
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </Typography.Text>
                    </Flex>
                </Flex>

                {!session.isCurrent && (
                    <Button
                        danger
                        disabled={isLoading}
                        onClick={() => setOpenConfirmationModal(true)}
                    >
                        Log out
                    </Button>
                )}
            </Flex>

            <ConfirmationModal
                isOpen={openConfirmationModal}
                handleCancel={() => setOpenConfirmationModal(false)}
                title="Log out this session?"
                description={`${deviceName} will be signed out of your account and will need to log in again.`}
                handleSubmit={async () => {
                    await onRevoke(session.id);
                    setOpenConfirmationModal(false);
                }}
                isLoading={isLoading}
            />
        </Flex>
    );
};

export default ActiveSessionCard;
