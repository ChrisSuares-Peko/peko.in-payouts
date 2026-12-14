import { Tabs } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

import LeaveApprovalsTab from './approvals/LeaveApprovalsTab';
import LeaveConfigurationTab from './configuration/LeaveConfigurationTab';
import LeaveTypesTab from './leaveTypes/LeaveTypesTab';
import PublicHolidaysTab from './publicHolidays/PublicHolidaysTab';

const SUB_TABS = [
    { key: 'types', label: 'Leave types', children: <LeaveTypesTab /> },
    { key: 'holidays', label: 'Public holidays', children: <PublicHolidaysTab /> },
    { key: 'config', label: 'Configuration', children: <LeaveConfigurationTab /> },
    { key: 'approvals', label: 'Approvals', children: <LeaveApprovalsTab /> },
];

// Payroll settings › Leave Policies. The sub-tab is in the link (?leaveTab=holidays), so it
// can be shared and survives a refresh.
const LeavePoliciesTab = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const params = new URLSearchParams(location.search);
    const requested = params.get('leaveTab');
    const activeKey = SUB_TABS.some(tab => tab.key === requested) ? (requested as string) : 'types';

    return (
        <Tabs
            activeKey={activeKey}
            items={SUB_TABS}
            destroyInactiveTabPane
            onChange={key => {
                params.set('leaveTab', key);
                navigate(`?${params.toString()}`, { replace: true });
            }}
        />
    );
};

export default LeavePoliciesTab;
