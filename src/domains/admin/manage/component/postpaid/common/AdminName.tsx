import { UserOutlined } from '@ant-design/icons';
import { Avatar, Flex, Typography } from 'antd';

import { useAppSelector } from '@src/hooks/store';

type Username = string | null | undefined;

type AdminNameProps = {
    username: Username;
    name?: string | null;
    avatar?: boolean;
    emptyLabel?: string;
    className?: string;
};

const SYSTEM_USERNAME = 'system';
const SYSTEM_LABEL = 'Peko system';

export const initialsOf = (name: string) =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join('');

export const adminLabel = (
    username: Username,
    name: string | null | undefined,
    sessionUsername: Username
) => {
    if (!username) return null;
    if (sessionUsername && username === sessionUsername) return 'You';
    if (username === SYSTEM_USERNAME) return SYSTEM_LABEL;
    return name?.trim() || username;
};

const AdminName = ({
    username,
    name,
    avatar = true,
    emptyLabel = '-',
    className = '',
}: AdminNameProps) => {
    const sessionUsername = useAppSelector(state => state.reducer.auth?.username);
    const label = adminLabel(username, name, sessionUsername);

    if (!label) {
        return (
            <Typography.Text className={`text-sm text-textBody ${className}`}>
                {emptyLabel}
            </Typography.Text>
        );
    }

    const initials = /^[a-z]/i.test(label) ? initialsOf(label) : '';
    return (
        <Flex align="center" gap={6} className={`inline-flex ${className}`}>
            {avatar && (
                <Avatar
                    size={24}
                    icon={initials ? undefined : <UserOutlined />}
                    className="shrink-0 !bg-bgIconCard text-xs font-medium !text-brandColor"
                >
                    {initials || undefined}
                </Avatar>
            )}
            <Typography.Text className="text-sm text-textHeadings">{label}</Typography.Text>
        </Flex>
    );
};

export default AdminName;
