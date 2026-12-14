import { useMemo } from 'react';

import { ArrowLeftOutlined } from '@ant-design/icons';
import { Badge, Flex, Image, Menu, MenuProps, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

import Logo from '@assets/mainLogo/standard';
import { NavText } from '@components/molecular/nav-section/vertical/NavText';
import { paths } from '@src/routes/paths';
import whitelabel from '@src/whitelabel';

import { PostpaidPage } from './postpaidPages';
import { postpaidPagePath } from './postpaidPaths';
import usePostpaidNavData from '../../../hooks/postpaid/usePostpaidNavData';
import { navCountsOf, usePostpaidOverviewState } from '../../../hooks/postpaid/usePostpaidOverview';

type PostpaidSidebarProps = {
    onNavigate?: () => void;
};

const itemLabel = (page: PostpaidPage, isActive: boolean, count: number) => (
    <Flex align="center" justify="space-between" gap={8} className="w-full">
        {NavText(page.label, isActive)}
        {count > 0 && (
            <Badge
                count={count}
                overflowCount={99}
                size="small"
                color={whitelabel.colors.primary}
                title={`${count} waiting`}
            />
        )}
    </Flex>
);

const PostpaidSidebar = ({ onNavigate }: PostpaidSidebarProps) => {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { pages } = usePostpaidNavData();
    const counts = navCountsOf(usePostpaidOverviewState()?.overview ?? null);

    const { items, selectedKey } = useMemo(() => {
        let active = '';
        const menu: MenuProps['items'] = [];
        pages.forEach((page, index) => {
            if (index > 0 && page.group !== pages[index - 1].group) {
                menu.push({ type: 'divider', key: `divider-${page.group}` });
            }
            const key = postpaidPagePath(page.slug);
            const isActive = pathname === key || pathname.startsWith(`${key}/`);
            if (isActive) active = key;
            const count = page.countKey && counts ? counts[page.countKey] : 0;
            menu.push({ key, icon: page.icon, label: itemLabel(page, isActive, count) });
        });
        return { items: menu, selectedKey: active };
    }, [pages, pathname, counts]);

    const go = (key: string) => {
        navigate(key);
        onNavigate?.();
    };

    return (
        <Flex
            vertical
            className="min-h-svh px-1 pb-4 bg-white border-r border-gray-200 border-solid"
        >
            <Flex
                align="center"
                gap={10}
                className="pt-4 pb-4 pl-6 cursor-pointer"
                onClick={() => go(postpaidPagePath(paths.postpaidAdmin.overview))}
            >
                <Image
                    src={Logo}
                    alt="logo"
                    preview={false}
                    width={100}
                    className="bg-transparent"
                />
                <span className="rounded-md bg-bgLightPink px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-textLightRed">
                    Postpaid
                </span>
            </Flex>
            <Menu
                mode="inline"
                items={items}
                selectedKeys={selectedKey ? [selectedKey] : []}
                onClick={({ key }) => go(key)}
                className="border-none"
            />
            {pages.length <= 1 && (
                <Typography.Text className="px-6 py-2 text-xs text-navTextColor">
                    No Postpaid pages are enabled for your role.
                </Typography.Text>
            )}
            <Menu
                mode="inline"
                selectable={false}
                items={[
                    {
                        key: paths.systemUser.dashboard,
                        icon: <ArrowLeftOutlined />,
                        label: NavText('Back to Admin', false),
                    },
                ]}
                onClick={({ key }) => go(key)}
                className="mt-auto border-none"
            />
        </Flex>
    );
};

export default PostpaidSidebar;
