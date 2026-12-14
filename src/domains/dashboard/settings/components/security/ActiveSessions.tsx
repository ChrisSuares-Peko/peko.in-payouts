import { useState } from 'react';

import { Button, Empty, Flex, Skeleton, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import ActiveSessionCard from './ActiveSessionCard';
import useActiveSessions from '../../hooks/security/useActiveSessions';

const ActiveSessions = () => {
    const {
        sessions,
        isLoading,
        loadFailed,
        isRevoking,
        reload,
        revokeSession,
        revokeOtherSessions,
    } = useActiveSessions();
    const [openLogoutAllModal, setOpenLogoutAllModal] = useState(false);

    const hasOtherSessions = sessions.some(session => !session.isCurrent);
    const isReady = !isLoading && !loadFailed;

    return (
        <Flex vertical className="gap-5 py-2 sm:py-6 mt-4">
            <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                <Flex vertical gap={4}>
                    <Typography.Title level={5}>Active Sessions</Typography.Title>
                    <Typography.Text className="text-sm text-textGray">
                        Devices currently signed in to your account. Log out any session you
                        don&apos;t recognise.
                    </Typography.Text>
                </Flex>

                {isReady && hasOtherSessions && (
                    <Button
                        danger
                        disabled={isRevoking}
                        onClick={() => setOpenLogoutAllModal(true)}
                    >
                        Log out all other sessions
                    </Button>
                )}
            </Flex>

            {isLoading && <Skeleton active avatar paragraph={{ rows: 3 }} />}

            {!isLoading && loadFailed && (
                <Empty description="We couldn't load your active sessions" className="mt-6">
                    <Button onClick={() => reload()}>Try again</Button>
                </Empty>
            )}

            {isReady && sessions.length === 0 && (
                <Empty description="No active sessions found" className="mt-6" />
            )}

            {isReady && sessions.length > 0 && (
                <Flex vertical gap={16}>
                    {sessions.map(session => (
                        <ActiveSessionCard
                            key={session.id}
                            session={session}
                            onRevoke={revokeSession}
                            isLoading={isRevoking}
                        />
                    ))}
                </Flex>
            )}

            <ConfirmationModal
                isOpen={openLogoutAllModal}
                handleCancel={() => setOpenLogoutAllModal(false)}
                title="Log out all other sessions?"
                description="Every device except this one will be signed out and will need to log in again."
                handleSubmit={async () => {
                    await revokeOtherSessions();
                    setOpenLogoutAllModal(false);
                }}
                isLoading={isRevoking}
            />
        </Flex>
    );
};

export default ActiveSessions;
