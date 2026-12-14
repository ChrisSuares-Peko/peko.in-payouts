import { useState } from 'react';

import { Avatar, Badge, Flex, Grid, Popover, Typography, theme } from 'antd';
import { IoIosClose } from 'react-icons/io';
import { Link, useNavigate } from 'react-router-dom';

import NotificationIcon from '@assets/icons/Notification.svg';
import NotificationsList from '@components/molecular/nav-section/NotificationsList';
import { paths } from '@routes/paths';
import { useAppSelector } from '@src/hooks/store';
import useNotificationApi from '@src/hooks/useNotificationApi';

const { Text } = Typography;

// The bell in the ESS header, the same as the corporate header's: unread count, the latest five in
// a popover with "See More" (the full list), live updates. On a phone a tap opens the full list,
// like the corporate mobile header. Leave approvals (and other services) send these notifications.
const EssNotificationBell = () => {
    const {
        token: { colorPrimary },
    } = theme.useToken();
    const navigate = useNavigate();
    const screens = Grid.useBreakpoint();
    const { resetNotificationCount } = useNotificationApi();
    const { notifications } = useAppSelector(state => state.reducer.user);
    const [open, setOpen] = useState(false);
    const count = notifications?.count || 0;

    const bell = (
        <Badge count={count} offset={[-5, 5]}>
            <Avatar
                shape="circle"
                src={NotificationIcon}
                className="cursor-pointer"
                aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
                onClick={() => {
                    resetNotificationCount();
                    if (!screens.md) navigate(paths.employee.notifications);
                }}
            />
        </Badge>
    );

    if (!screens.md) return bell;

    return (
        <Popover
            content={
                <div className="px-4">
                    {/* As a component, not NotificationsList(): it uses hooks, and this branch only
                        renders once the screen size is known (a plain call would change the hook
                        count between renders and crash the page). */}
                    <NotificationsList />
                    <Flex className="w-full py-4" justify="end">
                        {(notifications?.data?.length ?? 0) > 0 && (
                            <Link to={paths.employee.notifications}>
                                <Text
                                    className="text-sm"
                                    style={{ color: colorPrimary }}
                                    onClick={() => {
                                        resetNotificationCount();
                                        setOpen(false);
                                    }}
                                >
                                    See More
                                </Text>
                            </Link>
                        )}
                    </Flex>
                </div>
            }
            trigger="hover"
            styles={{ body: { padding: 0, minWidth: 260 } }}
            open={open}
            title={() => (
                <Flex className="px-8 py-4 border-b" justify="space-between">
                    <Text className="text-lg font-semibold">Notifications</Text>
                    <IoIosClose
                        className="text-2xl cursor-pointer text-black/45"
                        onClick={() => setOpen(false)}
                    />
                </Flex>
            )}
            placement="bottomRight"
            onOpenChange={setOpen}
        >
            {bell}
        </Popover>
    );
};

export default EssNotificationBell;
