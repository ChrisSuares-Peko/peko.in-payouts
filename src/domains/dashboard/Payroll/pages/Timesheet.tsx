import { useState } from 'react';

import { Button, Flex, Row, Tabs, TabsProps, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import useScreenSize from '@src/hooks/useScreenSize';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import MarkAttendanceModal from '../components/modals/MarkAttendanceModal';
import AttendanceBulkUploadModal from '../components/timesheet/bulkUpload/AttendanceBulkUploadModal';
import DailyLogTab from '../components/timesheet/DailyLogTab';
import DisputeTab from '../components/timesheet/DisputeTab';
import MonthlySummaryTab from '../components/timesheet/MonthlySummaryTab';
import OvertimeTab from '../components/timesheet/OvertimeTab';
import ShiftScheduleTab from '../components/timesheet/ShiftScheduleTab';

// Public holidays moved to Payroll settings › Leave Policies › Public holidays.
const tabItems: TabsProps['items'] = [
    { key: '1', label: 'Daily Log' },
    { key: '2', label: 'Monthly Summary' },
    { key: '3', label: 'Overtime' },
    { key: '5', label: 'Shift Schedule' },
    { key: '6', label: 'Dispute' },
];

const Timesheet = () => {
    const [activeTab, setActiveTab] = useState('1');
    const [markAttendanceOpen, setMarkAttendanceOpen] = useState(false);
    const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
    const [dailyRefetchTrigger, setDailyRefetchTrigger] = useState(0);
    const { xs, md } = useScreenSize();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const getButtonSize = (): 'small' | 'large' | 'middle' => {
        if (xs) return 'small';
        if (md) return 'large';
        return 'middle';
    };
    const btnSize = getButtonSize();

    return (
        <>
            <Row justify="space-between" align="middle" className="mb-4">
                <Typography.Text className="text-xl font-medium">Attendance</Typography.Text>
                {(activeTab === '1' || activeTab === '2') && (
                    <Flex gap={10}>
                        <Button danger size={btnSize} onClick={() => setBulkUploadOpen(true)}>
                            Bulk Upload
                        </Button>
                        <Button danger size={btnSize} onClick={() => setMarkAttendanceOpen(true)}>
                            Mark Attendance
                        </Button>
                    </Flex>
                )}
            </Row>

            {bulkUploadOpen && (
                <AttendanceBulkUploadModal
                    open={bulkUploadOpen}
                    handleCancel={() => setBulkUploadOpen(false)}
                    onUploaded={rows => {
                        dispatch(
                            showToast({
                                variant: 'success',
                                description: 'Please review the records',
                            })
                        );
                        navigate(
                            `/${paths.payroll.index}/${paths.payroll.timesheet}/${paths.payroll.bulkUpload}`,
                            { state: { rows } }
                        );
                    }}
                />
            )}

            <MarkAttendanceModal
                open={markAttendanceOpen}
                onCancel={() => setMarkAttendanceOpen(false)}
                onSuccess={() => setDailyRefetchTrigger(t => t + 1)}
            />

            <Tabs activeKey={activeTab} items={tabItems} onChange={setActiveTab} />

            {activeTab === '1' && <DailyLogTab refetchTrigger={dailyRefetchTrigger} />}
            {activeTab === '2' && <MonthlySummaryTab />}
            {activeTab === '3' && <OvertimeTab />}
            {activeTab === '5' && <ShiftScheduleTab />}
            {activeTab === '6' && <DisputeTab />}
        </>
    );
};

export default Timesheet;
