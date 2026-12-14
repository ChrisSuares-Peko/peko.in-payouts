import { useEffect } from 'react';

import {
    Alert,
    Col,
    DatePicker,
    Form,
    Input,
    Modal,
    Row,
    Select,
    TimePicker,
    Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { Formik } from 'formik';

import { ATTENDANCE_STATUS_LABELS } from './AttendanceBulkUploadTable';
import { AttendanceBulkRow } from '../../../api/dashBoardIndex';
import { useAvailableLeavePoliciesApi } from '../../../hooks/leavesAndAttendanceHooks/useAvailableLeavePoliciesApi';

const STATUS_OPTIONS = Object.entries(ATTENDANCE_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
}));
const TIME_STATUSES = ['present', 'late', 'half-day'];

type EditValues = Pick<
    AttendanceBulkRow,
    'employeeId' | 'date' | 'status' | 'checkIn' | 'checkOut' | 'leaveType' | 'notes'
>;

// "DD-MM-YYYY" ↔ Dayjs, built from the calendar parts so the picked date never shifts
// with the browser's timezone — the server reads the string as an IST date.
const parseDate = (value: string): Dayjs | null => {
    const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
    if (!match) return null;
    return dayjs(new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])));
};

const parseTime = (value: string): Dayjs | null => {
    const match = /^(\d{2}):(\d{2})$/.exec(value);
    if (!match) return null;
    return dayjs().hour(Number(match[1])).minute(Number(match[2])).second(0);
};

type AttendanceBulkEditModalProps = {
    open: boolean;
    row: AttendanceBulkRow;
    isSaving: boolean;
    onCancel: () => void;
    onSave: (values: EditValues) => void;
};

const AttendanceBulkEditModal = ({
    open,
    row,
    isSaving,
    onCancel,
    onSave,
}: AttendanceBulkEditModalProps) => {
    const { leaves, getLeave } = useAvailableLeavePoliciesApi();

    useEffect(() => {
        if (row.employee) getLeave(row.employee);
    }, [row.employee, getLeave]);

    const leaveOptions = leaves.map(leave => ({ value: leave.label, label: leave.label }));

    return (
        <Formik<EditValues>
            initialValues={{
                employeeId: row.employeeId,
                date: row.date,
                status: row.status,
                checkIn: row.checkIn,
                checkOut: row.checkOut,
                leaveType: row.leaveType,
                notes: row.notes,
            }}
            enableReinitialize
            onSubmit={values => {
                const timesUsed = TIME_STATUSES.includes(values.status);
                onSave({
                    ...values,
                    employeeId: values.employeeId.trim(),
                    notes: values.notes.trim(),
                    checkIn: timesUsed ? values.checkIn : '',
                    checkOut: timesUsed ? values.checkOut : '',
                    leaveType: values.status === 'on-leave' ? values.leaveType : '',
                });
            }}
        >
            {({ values, setFieldValue, handleSubmit }) => {
                const timesUsed = TIME_STATUSES.includes(values.status);
                return (
                    <Modal
                        title={
                            <div>
                                <Typography.Text className="text-lg font-semibold block">
                                    Edit Attendance Row
                                </Typography.Text>
                                <Typography.Text type="secondary" className="text-sm font-normal">
                                    {`Excel row ${row.rowNumber}${row.employeeName ? ` · ${row.employeeName}` : ''}`}
                                </Typography.Text>
                            </div>
                        }
                        open={open}
                        onCancel={onCancel}
                        onOk={() => handleSubmit()}
                        okText="Save"
                        okButtonProps={{ danger: true, loading: isSaving }}
                        width={560}
                        destroyOnClose
                    >
                        {row.errors.length > 0 && (
                            <Alert
                                type="error"
                                showIcon
                                className="mb-3"
                                message={
                                    <ul className="m-0 pl-4">
                                        {row.errors.map(error => (
                                            <li key={error}>{error}</li>
                                        ))}
                                    </ul>
                                }
                            />
                        )}
                        {row.warnings.length > 0 && (
                            <Alert
                                type="warning"
                                showIcon
                                className="mb-3"
                                message={
                                    <ul className="m-0 pl-4">
                                        {row.warnings.map(warning => (
                                            <li key={warning}>{warning}</li>
                                        ))}
                                    </ul>
                                }
                            />
                        )}

                        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
                            <Row gutter={16}>
                                <Col span={12}>
                                    <Form.Item label="Employee ID" required>
                                        <Input
                                            value={values.employeeId}
                                            onChange={e =>
                                                setFieldValue('employeeId', e.target.value)
                                            }
                                            placeholder="Employee ID"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item label="Date" required>
                                        <DatePicker
                                            className="w-full"
                                            format="DD-MM-YYYY"
                                            value={parseDate(values.date)}
                                            maxDate={dayjs()}
                                            needConfirm={false}
                                            onChange={date =>
                                                setFieldValue(
                                                    'date',
                                                    date ? date.format('DD-MM-YYYY') : ''
                                                )
                                            }
                                        />
                                    </Form.Item>
                                </Col>
                            </Row>

                            <Form.Item label="Status" required>
                                <Select
                                    options={STATUS_OPTIONS}
                                    value={
                                        ATTENDANCE_STATUS_LABELS[values.status]
                                            ? values.status
                                            : undefined
                                    }
                                    placeholder="Select status"
                                    onChange={value => setFieldValue('status', value)}
                                />
                            </Form.Item>

                            {values.status === 'on-leave' && (
                                <Form.Item
                                    label="Leave Type"
                                    extra="Needed only when no leave exists on this date"
                                >
                                    {row.employee ? (
                                        <Select
                                            allowClear
                                            options={leaveOptions}
                                            value={values.leaveType || undefined}
                                            placeholder="Select leave type"
                                            onChange={value =>
                                                setFieldValue('leaveType', value ?? '')
                                            }
                                        />
                                    ) : (
                                        <Input
                                            value={values.leaveType}
                                            onChange={e =>
                                                setFieldValue('leaveType', e.target.value)
                                            }
                                            placeholder="Leave type"
                                        />
                                    )}
                                </Form.Item>
                            )}

                            <Row gutter={16}>
                                <Col span={12}>
                                    <Form.Item label="Check-In Time (IST)" required={timesUsed}>
                                        <TimePicker
                                            className="w-full"
                                            format="hh:mm A"
                                            use12Hours
                                            needConfirm={false}
                                            disabled={!timesUsed}
                                            value={parseTime(values.checkIn)}
                                            onChange={time =>
                                                setFieldValue(
                                                    'checkIn',
                                                    time ? time.format('HH:mm') : ''
                                                )
                                            }
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item
                                        label="Check-Out Time (IST)"
                                        required={values.status === 'half-day'}
                                    >
                                        <TimePicker
                                            className="w-full"
                                            format="hh:mm A"
                                            use12Hours
                                            needConfirm={false}
                                            disabled={!timesUsed}
                                            value={parseTime(values.checkOut)}
                                            onChange={time =>
                                                setFieldValue(
                                                    'checkOut',
                                                    time ? time.format('HH:mm') : ''
                                                )
                                            }
                                        />
                                    </Form.Item>
                                </Col>
                            </Row>

                            <Form.Item label="Notes">
                                <Input.TextArea
                                    value={values.notes}
                                    onChange={e => setFieldValue('notes', e.target.value)}
                                    placeholder="Add any notes about this attendance record..."
                                    autoSize={{ minRows: 2 }}
                                    maxLength={300}
                                    showCount
                                />
                            </Form.Item>
                        </Form>
                    </Modal>
                );
            }}
        </Formik>
    );
};

export default AttendanceBulkEditModal;
