import { useCallback, useEffect, useState } from 'react';

import { Flex, Tabs, Typography } from 'antd';
import type { TabsProps } from 'antd';
import { useLocation } from 'react-router-dom';

import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

import { ContactUs, Tickets } from '../components';

const NeedHelp = () => {
    const { state } = useLocation();
    const [activeTabKey, setActiveTabKey] = useState<string>(() =>
        state?.raiseTicket && checkSubServiceAccessCorporate('Need Help', 'Tickets') ? '2' : '1'
    );
    const [shouldRefreshTickets, setShouldRefreshTickets] = useState(false);
    const isComingFromDashboard = state ? state.item : null;

    const { Text } = Typography;

    useEffect(() => {
        if (isComingFromDashboard) {
            setActiveTabKey('1');
        }
    }, [isComingFromDashboard]);

    const handleTabChange = useCallback((key: string) => {
        setActiveTabKey(key);
    }, []);

    useEffect(() => {}, [activeTabKey]);

    const items: TabsProps['items'] = [
        {
            key: '1',
            label: 'Contact Us',
            children: <ContactUs />,
        },
        {
            key: '2',
            label: 'Tickets',
            children: (
                <Tickets
                    shouldRefreshTickets={shouldRefreshTickets}
                    setShouldRefreshTickets={setShouldRefreshTickets}
                />
            ),
        },
    ];

    const filteredItems = items.filter(item => {
        const serviceName = item.label;
        return checkSubServiceAccessCorporate('Need Help', serviceName as string);
    });

    return (
        <Flex vertical gap={20}>
            <Text className="text-lg font-medium sm:text-xl">Help</Text>
            <Tabs
                activeKey={activeTabKey}
                defaultActiveKey="1"
                items={filteredItems}
                onChange={handleTabChange}
            />
        </Flex>
    );
};

export default NeedHelp;
