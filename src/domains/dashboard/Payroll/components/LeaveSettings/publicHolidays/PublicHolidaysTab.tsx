import { useState } from 'react';

import { DeleteOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Flex, Segmented, Tag, Typography } from 'antd';
import type { TableProps } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import HolidayFormModal from './HolidayFormModal';
import { dateRangeText, longDate, plural, PUBLIC_HOLIDAYS_PREVIEW_PATH } from './holidayText';
import { PublicHoliday } from '../../../api/publicHolidays';
import { useHolidayBulkUpload } from '../../../hooks/leaveSettings/useHolidayBulkUpload';
import { usePublicHolidays } from '../../../hooks/leaveSettings/usePublicHolidays';
import PayrollBulkUploadModal from '../../modals/PayrollBulkUploadModal';
import { InfoTip } from '../leaveTypes/LeaveTypeFields';

const THIS_YEAR = new Date().getFullYear();
const YEARS = [THIS_YEAR - 1, THIS_YEAR, THIS_YEAR + 1];

// "2027-01-26" → 2027
const yearOf = (date: string) => Number(date.slice(0, 4)) || THIS_YEAR;

// Popup target: a holiday to edit, 'new' for Add holiday, or closed.
type FormTarget = PublicHoliday | 'new' | null;

// Payroll settings › Leave Policies › Public holidays: the company's holidays for a year.
const PublicHolidaysTab = () => {
    const location = useLocation();
    // After a bulk upload the preview page sends back the year the holidays went into.
    const [year, setYear] = useState<number>(
        () => (location.state as { holidayYear?: number } | null)?.holidayYear ?? THIS_YEAR
    );
    // Last, this and next year — plus the shown year if a save took HR outside that range.
    const yearOptions = (YEARS.includes(year) ? YEARS : [...YEARS, year].sort((a, b) => a - b)).map(
        option => ({
            value: option,
            label: String(option),
        })
    );
    const [form, setForm] = useState<FormTarget>(null);
    const [removing, setRemoving] = useState<PublicHoliday | null>(null);
    const [bulkOpen, setBulkOpen] = useState(false);
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { data, loading, saving, addHoliday, saveHoliday, removeHoliday } =
        usePublicHolidays(year);
    const { downloadTemplate, reviewFile, templateLoading, checking } = useHolidayBulkUpload();

    const today = data?.today ?? new Date().toISOString().slice(0, 10);
    const holidays = data?.holidays ?? [];

    const columns: TableProps<PublicHoliday>['columns'] = [
        {
            title: 'Holiday',
            key: 'name',
            render: (_value, holiday) => (
                <Flex align="center" gap={8} wrap="wrap">
                    <Typography.Text className="font-medium">{holiday.name}</Typography.Text>
                    {holiday.onWeeklyOff && (
                        <Tag className="m-0" bordered={false}>
                            Weekly off
                        </Tag>
                    )}
                </Flex>
            ),
        },
        {
            title: 'Date',
            key: 'date',
            render: (_value, holiday) => dateRangeText(holiday.from, holiday.to),
        },
        { title: 'Days', dataIndex: 'days', key: 'days', width: 80 },
        {
            title: 'Reminder',
            key: 'reminder',
            render: (_value, holiday) => {
                if (!holiday.reminderDate) return '—';
                return (
                    <Flex vertical>
                        <span>{longDate(holiday.reminderDate)}</span>
                        {holiday.reminderSent && (
                            <Typography.Text type="secondary" className="text-xs">
                                Sent
                            </Typography.Text>
                        )}
                    </Flex>
                );
            },
        },
        {
            title: 'Action',
            key: 'action',
            width: 180,
            render: (_value, holiday) => (
                <Flex gap={8} align="center">
                    <Button size="small" onClick={() => setForm(holiday)}>
                        Edit
                    </Button>
                    <Button
                        size="small"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => setRemoving(holiday)}
                    >
                        Remove
                    </Button>
                </Flex>
            ),
        },
    ];

    const handleSubmit = async (input: Parameters<typeof addHoliday>[0]) => {
        const saved =
            form && form !== 'new' ? await saveHoliday(form, input) : await addHoliday(input);
        if (saved) {
            setForm(null);
            // Show the year the holiday is in, so it doesn't seem to disappear.
            setYear(yearOf(saved.from));
        }
        return saved;
    };

    // Same flow as the other bulk uploads: check the file, then review it on the preview page.
    const handleBulkUpload = async (file: File) => {
        const review = await reviewFile(file);
        if (!review) return;
        dispatch(showToast({ variant: 'success', description: 'Please review the records' }));
        navigate(PUBLIC_HOLIDAYS_PREVIEW_PATH, { state: { rows: review.rows, today } });
    };

    const handleRemove = async () => {
        if (!removing) return;
        const done = await removeHoliday(removing);
        if (done) setRemoving(null);
    };

    return (
        <Flex vertical gap={16}>
            <Flex justify="space-between" align="center" gap={10} wrap="wrap">
                <Flex align="center" gap={6}>
                    <Typography.Text className="text-sm font-semibold text-textHeadings">
                        Public holidays
                    </Typography.Text>
                    <InfoTip
                        label="About public holidays"
                        title="Office-wide days off. They show in every calendar, aren't counted as leave days, and decide comp off. A holiday on a weekly off doesn't give an extra day off. A holiday can be one day or a range (e.g. Diwali, 3 days). Employees get a reminder email on the reminder date."
                    />
                </Flex>
                <Flex align="center" gap={10} wrap="wrap">
                    <Segmented
                        value={year}
                        onChange={value => setYear(Number(value))}
                        options={yearOptions}
                    />
                    <Button icon={<UploadOutlined />} onClick={() => setBulkOpen(true)}>
                        Bulk upload
                    </Button>
                    <Button
                        type="primary"
                        danger
                        icon={<PlusOutlined />}
                        onClick={() => setForm('new')}
                    >
                        Add holiday
                    </Button>
                </Flex>
            </Flex>

            <GenericTable
                rowKey={(holiday: PublicHoliday) => holiday.id}
                columns={columns}
                dataSource={holidays}
                loading={loading}
                pagination={{ pageSize: 20, hideOnSinglePage: true }}
                scroll={{ x: 760 }}
                locale={{
                    emptyText: `No holidays for ${year}. Add the year's public holidays, or upload them in bulk.`,
                }}
            />

            {data && holidays.length > 0 && (
                <Typography.Text type="secondary" className="text-xs">
                    {`${plural(data.holidayCount, 'holiday')} in ${year} · ${data.onWorkingDaysCount} on working days`}
                </Typography.Text>
            )}

            {form && (
                <HolidayFormModal
                    title={form === 'new' ? 'Add holiday' : `Edit ${form.name}`}
                    initial={
                        form === 'new'
                            ? null
                            : {
                                  name: form.name,
                                  from: form.from,
                                  to: form.to,
                                  reminder: form.reminderDate ?? '',
                              }
                    }
                    today={today}
                    saving={saving}
                    okText={form === 'new' ? 'Add holiday' : 'Save'}
                    onCancel={() => setForm(null)}
                    onSubmit={handleSubmit}
                />
            )}

            {bulkOpen && (
                <PayrollBulkUploadModal
                    open={bulkOpen}
                    handleCancel={() => setBulkOpen(false)}
                    onUpload={handleBulkUpload}
                    onDownloadTemplate={downloadTemplate}
                    isUploading={checking}
                    isTemplateLoading={templateLoading}
                />
            )}

            <ConfirmationModal
                isOpen={!!removing}
                handleCancel={() => setRemoving(null)}
                title={`Remove ${removing?.name ?? 'this holiday'}?`}
                description="It will no longer be a day off for employees."
                handleSubmit={handleRemove}
                isLoading={saving}
                okText="Remove"
            />
        </Flex>
    );
};

export default PublicHolidaysTab;
