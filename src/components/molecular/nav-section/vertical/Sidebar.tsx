import { memo, useMemo } from 'react';

import { Flex, Image, Menu, message } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

import logo from '@assets/mainLogo/standard';
import { PekoPackages, RoleName } from '@customtypes/general';
import { useAppSelector } from '@src/hooks/store';
import { useRootPath } from '@src/hooks/useRootPath';

import { findActiveNavKey, transformNavData, useNavMenuOpenKeys } from './navMenu';
import { useNavData } from './SidebarData';

const Sidebar = () => {
    const location = useLocation();
    const navData = useNavData();
    const navigate = useNavigate();
    const rootPath = useRootPath();
    const transformedNavData = useMemo(() => transformNavData(navData || []), [navData]);
    const { packageName, role } = useAppSelector(state => state.reducer.auth);
    const handleClick = (key: string) => {
        const path = key.replace(/^\//, '');

        if (role === RoleName.CORPORATE && typeof Moengage?.track_event === 'function') {
            Moengage.track_event('service_viewed', {
                service_name: path,
            });
        }
    };

    const activeKey = useMemo(
        () => findActiveNavKey(transformedNavData, location.pathname),
        [transformedNavData, location.pathname]
    );
    const { openKeys, setOpenKeys } = useNavMenuOpenKeys(transformedNavData, location.pathname);
    return (
        <div className="px-1 pb-4 overflow-x-hidden bg-white border-r border-gray-200 border-solid min-h-svh">
            <Flex className="w-full pt-2 pb-4 pl-6 ">
                <Image
                    src={
                        packageName === PekoPackages.Basic || role !== 'corporate' ? logo : logo // PekoOne
                    }
                    alt="logo"
                    onClick={() => navigate(rootPath)}
                    className="bg-transparent cursor-pointer"
                    preview={false}
                    width={120}
                />
            </Flex>
            <Menu
                className="app-sidebar-menu [&_.ant-menu-sub.ant-menu-inline]:!bg-transparent"
                mode="inline"
                items={transformedNavData}
                selectedKeys={[activeKey, location.pathname]}
                openKeys={openKeys}
                onOpenChange={setOpenKeys}
                onClick={({ key }) => {
                    if (key !== '') {
                        handleClick(key);
                        navigate(key, { state: { initialActiveTab: '1' } });
                    } else {
                        message.error('non clickable');
                    }
                }}
            />
        </div>
    );
};

export default memo(Sidebar);
