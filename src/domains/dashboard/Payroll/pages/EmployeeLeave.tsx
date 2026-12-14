import React, { useCallback, useState } from 'react';

import { Badge, Col, ConfigProvider, Flex, Row, Tabs, TabsProps } from 'antd';
import { Content } from 'antd/es/layout/layout';
import { useSearchParams } from 'react-router-dom';

import { ESS_LEAVE_THEME } from '@src/domains/employee/components/leave/essLeaveTheme';

import AddLeaveDrawer from '../components/leavePages/AddLeaveDrawer';
import HrBalancesTab from '../components/leavePages/HrBalancesTab';
import HrLeavesTab from '../components/leavePages/HrLeavesTab';
import HrOverviewTab from '../components/leavePages/HrOverviewTab';
import HrRequestsTab from '../components/leavePages/HrRequestsTab';
import LeavesAttendanceHeader from '../components/Leaves/LeavesAttendanceHeader';

// Payroll → Leave, as in the prototype: Overview (first, and where the page opens) · Leaves ·
// Requests · Balances. ?tab=leaves / requests / balances open the others. After any change
// (Add leave, a cancel, a decision, an adjustment) every tab reloads.

type LeaveTab = 'overview' | 'leaves' | 'requests' | 'balances';
const TABS: LeaveTab[] = ['overview', 'leaves', 'requests', 'balances'];

const EmployeeLeave = () => {
    const [openLeaveApplicationModal, setOpenLeaveApplicationModal] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();
    const tabParam = searchParams.get('tab') as LeaveTab | null;
    const activeTabKey: LeaveTab = tabParam && TABS.includes(tabParam) ? tabParam : 'overview';
    const setActiveTabKey = (key: string) =>
        setSearchParams(key === 'overview' ? {} : { tab: key }, { replace: true });
    const [waitingCount, setWaitingCount] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);
    const onCount = useCallback((count: number) => setWaitingCount(count), []);
    const reloadAll = useCallback(() => setReloadKey(n => n + 1), []);

    const items: TabsProps['items'] = [
        {
            key: 'overview',
            label: 'Overview',
            children: (
                <ConfigProvider theme={ESS_LEAVE_THEME}>
                    <HrOverviewTab
                        reloadKey={reloadKey}
                        onChanged={reloadAll}
                        onOpenRequests={() => setActiveTabKey('requests')}
                    />
                </ConfigProvider>
            ),
        },
        {
            key: 'leaves',
            label: 'Leaves',
            children: (
                <ConfigProvider theme={ESS_LEAVE_THEME}>
                    <HrLeavesTab reloadKey={reloadKey} onChanged={reloadAll} />
                </ConfigProvider>
            ),
        },
        {
            key: 'requests',
            // Mounted straight away so the tab shows its count before it's opened.
            forceRender: true,
            label: (
                <Flex align="center" gap={6}>
                    Requests
                    {waitingCount > 0 && <Badge count={waitingCount} size="small" />}
                </Flex>
            ),
            children: (
                <ConfigProvider theme={ESS_LEAVE_THEME}>
                    <HrRequestsTab reloadKey={reloadKey} onCount={onCount} onChanged={reloadAll} />
                </ConfigProvider>
            ),
        },
        {
            key: 'balances',
            label: 'Balances',
            children: (
                <ConfigProvider theme={ESS_LEAVE_THEME}>
                    <HrBalancesTab reloadKey={reloadKey} onChanged={reloadAll} />
                </ConfigProvider>
            ),
        },
    ];
    return (
        <Content>
            <Row className="mt-3">
                <Col span={24}>
                    <LeavesAttendanceHeader onAddLeave={() => setOpenLeaveApplicationModal(true)} />
                </Col>
            </Row>
            <Row>
                <Col xs={24} className="mt-5">
                    <Tabs activeKey={activeTabKey} onChange={setActiveTabKey} items={items} />
                </Col>
            </Row>
            {openLeaveApplicationModal && (
                <AddLeaveDrawer
                    open
                    onClose={() => setOpenLeaveApplicationModal(false)}
                    onAdded={() => {
                        setOpenLeaveApplicationModal(false);
                        reloadAll();
                    }}
                />
            )}
        </Content>
    );
};

export default EmployeeLeave;
