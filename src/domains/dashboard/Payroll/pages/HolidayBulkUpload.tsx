import { useState } from 'react';

import { Button, Col, Flex, Row, Typography } from 'antd';
import { Content } from 'antd/es/layout/layout';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { HolidayBulkRow, HolidayInput } from '../api/publicHolidays';
import HolidayBulkUploadTable from '../components/LeaveSettings/publicHolidays/HolidayBulkUploadTable';
import HolidayFormModal from '../components/LeaveSettings/publicHolidays/HolidayFormModal';
import { PUBLIC_HOLIDAYS_PATH } from '../components/LeaveSettings/publicHolidays/holidayText';
import PayrollBulkUploadModal from '../components/modals/PayrollBulkUploadModal';
import { useHolidayBulkUpload } from '../hooks/leaveSettings/useHolidayBulkUpload';

type PreviewState = { rows?: HolidayBulkRow[]; today?: string } | null;

// The year most of the imported holidays are in (earliest on a tie), so Public holidays
// opens on it after Save & Submit.
const mainYearOf = (rows: HolidayBulkRow[]) => {
    const counts = new Map<number, number>();
    rows.filter(row => row.status === 'READY').forEach(row => {
        const year = Number(row.from.slice(0, 4));
        if (year) counts.set(year, (counts.get(year) ?? 0) + 1);
    });
    let best: number | undefined;
    counts.forEach((count, year) => {
        if (
            best === undefined ||
            count > (counts.get(best) ?? 0) ||
            (count === counts.get(best) && year < best)
        ) {
            best = year;
        }
    });
    return best;
};

// Problem rows first (as in the other previews), then by Excel row.
const sortRows = (rows: HolidayBulkRow[]) =>
    [...rows].sort((a, b) => {
        const rank = (row: HolidayBulkRow) => (row.status === 'PROBLEM' ? 0 : 1);
        return rank(a) - rank(b) || a.rowNumber - b.rowNumber;
    });

// Preview Bulk Upload for public holidays — same layout as the employee and attendance
// previews. Rows arrive through router state from the Public holidays tab's upload.
function HolidayBulkUpload() {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const state = location.state as PreviewState;

    const [rows, setRows] = useState<HolidayBulkRow[]>(sortRows(state?.rows ?? []));
    const [openUploadModal, setOpenUploadModal] = useState(false);
    const [editing, setEditing] = useState<HolidayBulkRow | null>(null);
    const today = state?.today ?? new Date().toISOString().slice(0, 10);

    const {
        downloadTemplate,
        reviewFile,
        reviewRows,
        importRows,
        templateLoading,
        checking,
        importing,
    } = useHolidayBulkUpload();

    // Opened directly (bookmark, refresh) with nothing uploaded — back to Public holidays.
    if (rows.length === 0) return <Navigate to={PUBLIC_HOLIDAYS_PATH} replace />;

    const totalCount = rows.length;
    const errorCount = rows.filter(row => row.status === 'PROBLEM').length;
    const skippedCount = rows.filter(row => row.status === 'ALREADY_ADDED').length;
    const readyCount = rows.filter(row => row.status === 'READY').length;

    const handleSaveRow = async (input: HolidayInput) => {
        if (!editing) return false;
        const updated = rows.map(row =>
            row.rowNumber === editing.rowNumber ? { ...row, ...input } : row
        );
        // The whole file is checked again — overlaps depend on the other rows too.
        const review = await reviewRows(updated);
        if (!review) return false;
        setRows(sortRows(review.rows));
        setEditing(null);
        return review;
    };

    const handleReupload = async (file: File) => {
        const review = await reviewFile(file);
        if (review) {
            setRows(sortRows(review.rows));
            setOpenUploadModal(false);
            dispatch(showToast({ variant: 'success', description: 'Please review the records' }));
        }
    };

    const handleSubmit = async () => {
        const result = await importRows(rows);
        if (result) {
            dispatch(
                showToast({
                    variant: 'success',
                    description: `${result.added} holiday${result.added === 1 ? '' : 's'} added`,
                })
            );
            // replace: Back must not return to an already-saved preview.
            navigate(PUBLIC_HOLIDAYS_PATH, {
                replace: true,
                state: { holidayYear: mainYearOf(rows) },
            });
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
                                disabled={importing}
                            >
                                Reupload
                            </Button>
                            <Button
                                type="primary"
                                danger
                                onClick={handleSubmit}
                                loading={importing}
                                disabled={errorCount > 0 || readyCount === 0}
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
                    {skippedCount > 0 && (
                        <Typography.Paragraph type="secondary" className="text-xs mt-1">
                            {`${skippedCount} already added — they'll be skipped.`}
                        </Typography.Paragraph>
                    )}
                </Col>
                <Col xs={24}>
                    <HolidayBulkUploadTable rows={rows} onEdit={setEditing} />
                </Col>
            </Row>

            {openUploadModal && (
                <PayrollBulkUploadModal
                    open={openUploadModal}
                    handleCancel={() => setOpenUploadModal(false)}
                    onUpload={handleReupload}
                    onDownloadTemplate={downloadTemplate}
                    isUploading={checking}
                    isTemplateLoading={templateLoading}
                />
            )}

            {editing && (
                <HolidayFormModal
                    title="View and Edit"
                    initial={{
                        name: editing.name,
                        from: editing.from,
                        to: editing.to,
                        reminder: editing.reminder,
                    }}
                    problems={editing.problems}
                    today={today}
                    saving={checking}
                    onCancel={() => setEditing(null)}
                    onSubmit={handleSaveRow}
                />
            )}
        </Content>
    );
}

export default HolidayBulkUpload;
