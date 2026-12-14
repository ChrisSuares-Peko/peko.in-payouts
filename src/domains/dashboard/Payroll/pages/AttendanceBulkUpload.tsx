import { useState } from 'react';

import { Button, Col, Flex, Row, Typography } from 'antd';
import { Content } from 'antd/es/layout/layout';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { AttendanceBulkRow } from '../api/dashBoardIndex';
import AttendanceBulkEditModal from '../components/timesheet/bulkUpload/AttendanceBulkEditModal';
import AttendanceBulkUploadModal from '../components/timesheet/bulkUpload/AttendanceBulkUploadModal';
import AttendanceBulkUploadTable from '../components/timesheet/bulkUpload/AttendanceBulkUploadTable';
import {
    useAttendanceBulkCreate,
    useAttendanceBulkValidate,
} from '../hooks/leavesAndAttendanceHooks/useAttendanceBulkUpload';

const ATTENDANCE_PATH = `/${paths.payroll.index}/${paths.payroll.timesheet}`;

// Preview Bulk Upload for attendance — same layout as the employee preview page
// (pages/EmployeeBulkUpload). Rows arrive through router state from the Attendance page's
// upload modal (no Redux slice); they live in this page's state while HR fixes them.
function AttendanceBulkUpload() {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const [rows, setRows] = useState<AttendanceBulkRow[]>(
        (location.state as { rows?: AttendanceBulkRow[] } | null)?.rows ?? []
    );
    const [openUploadModal, setOpenUploadModal] = useState(false);
    const [editIndex, setEditIndex] = useState<number | null>(null);

    const { validateRows, isLoading: isValidating } = useAttendanceBulkValidate();
    const { createRows, isLoading: isSaving } = useAttendanceBulkCreate();

    // Opened directly (bookmark, new tab) with nothing uploaded — go back to Attendance.
    if (rows.length === 0) return <Navigate to={ATTENDANCE_PATH} replace />;

    const totalCount = rows.length;
    const errorCount = rows.filter(row => row.errors.length > 0).length;

    const handleSaveRow = async (values: Partial<AttendanceBulkRow>) => {
        if (editIndex === null) return;
        const updated = rows.map((row, index) =>
            index === editIndex ? { ...row, ...values } : row
        );
        // The whole file is re-checked, not just this row — duplicates and leave balance
        // depend on the other rows too.
        const validated = await validateRows(updated);
        if (validated) {
            setRows(validated);
            setEditIndex(null);
        }
    };

    const handleSubmit = async () => {
        const response = await createRows(rows);
        if (response.success) {
            const failedCount = response.result.failed.length;
            dispatch(
                showToast({
                    variant: failedCount > 0 ? 'warning' : 'success',
                    description: response.message,
                })
            );
            // replace: Back must not return to an already-saved preview.
            navigate(ATTENDANCE_PATH, { replace: true });
        } else if (response.jsonData) {
            setRows(response.jsonData);
        }
    };

    return (
        <Content>
            <Row className="mt-3">
                <Col span={24}>
                    <Flex className="flex-col md:justify-between md:flex-row">
                        <Typography.Paragraph className="text-xl font-medium">
                            Preview Bulk Upload
                        </Typography.Paragraph>

                        <Flex gap={10} className="justify-end">
                            <Button
                                danger
                                onClick={() => setOpenUploadModal(true)}
                                disabled={isSaving}
                            >
                                Reupload
                            </Button>
                            <Button
                                type="primary"
                                danger
                                onClick={handleSubmit}
                                loading={isSaving}
                                disabled={errorCount > 0 || totalCount === 0}
                            >
                                Save & Submit
                            </Button>
                        </Flex>
                    </Flex>

                    <Typography.Paragraph type="secondary" className="mt-3">
                        Total Records: <span className="font-semibold">{totalCount}</span>
                    </Typography.Paragraph>
                    <Typography.Paragraph type="danger" className="text-sm mt-1">
                        ({errorCount} out of {totalCount} records have errors)
                    </Typography.Paragraph>
                    <Typography.Paragraph type="secondary" className="text-xs mt-1">
                        All dates and times are in IST.
                    </Typography.Paragraph>
                </Col>
                <Col xs={24}>
                    <AttendanceBulkUploadTable rows={rows} onEdit={setEditIndex} />
                </Col>
            </Row>

            {openUploadModal && (
                <AttendanceBulkUploadModal
                    open={openUploadModal}
                    handleCancel={() => setOpenUploadModal(false)}
                    onUploaded={uploaded => {
                        setRows(uploaded);
                        setOpenUploadModal(false);
                        dispatch(
                            showToast({
                                variant: 'success',
                                description: 'Please review the records',
                            })
                        );
                    }}
                />
            )}

            {editIndex !== null && rows[editIndex] && (
                <AttendanceBulkEditModal
                    open
                    row={rows[editIndex]}
                    isSaving={isValidating}
                    onCancel={() => setEditIndex(null)}
                    onSave={handleSaveRow}
                />
            )}
        </Content>
    );
}

export default AttendanceBulkUpload;
