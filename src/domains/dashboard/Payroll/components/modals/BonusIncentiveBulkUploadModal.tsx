import { useMemo, useRef, useState } from 'react';

import { DownloadOutlined, LoadingOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Flex, Modal, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { saveAs } from 'file-saver';

import { useAppSelector } from '@src/hooks/store';

import {
    BonusIncentiveUpload,
    getBonusIncentiveTemplate,
    uploadBonusIncentiveFile,
} from '../../api/bonusIncentiveUpload';
import {
    MONTH_NAMES,
    PAYMENT_TYPE_OPTIONS,
    selectableUploadMonths,
    uploadFileError,
} from '../../utils/bonusIncentive';

type BonusIncentiveBulkUploadModalProps = {
    open: boolean;
    handleCancel: () => void;
    // The month the pop-up starts on: the month in view on Salary Details, or the month being
    // previewed when reuploading.
    month: number;
    year: number;
    onUploaded: (upload: BonusIncentiveUpload) => void;
};

// "Bulk Upload Bonus & Incentives", laid out as in the prototype: a note, a month picker
// (last 12 months and next month), Upload New, Submit / Cancel, the template link and the
// six types. A problem with the file shows under "Upload New" and the pop-up stays.
const BonusIncentiveBulkUploadModal = ({
    open,
    handleCancel,
    month,
    year,
    onUploaded,
}: BonusIncentiveBulkUploadModalProps) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const monthOptions = useMemo(() => selectableUploadMonths(), []);
    const startValue = `${year}-${month}`;
    const [selected, setSelected] = useState(
        monthOptions.some(o => o.value === startValue) ? startValue : monthOptions[1].value
    );
    const selectedMonth = monthOptions.find(o => o.value === selected) || monthOptions[1];
    const pickerValue = dayjs(new Date(selectedMonth.year, selectedMonth.month - 1, 1));
    const isSelectable = (date: Dayjs) => monthOptions.some(o => o.value === `${date.year()}-${date.month() + 1}`);

    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const downloadTemplate = async () => {
        setIsDownloading(true);
        const data = await getBonusIncentiveTemplate({
            userId: id,
            userType: role,
            month: selectedMonth.month,
            year: selectedMonth.year,
        });
        if (data && data.buffer?.data) {
            const blob = new Blob([new Uint8Array(data.buffer.data)], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            saveAs(
                blob,
                data.fileName || `Bonus-Incentives-${MONTH_NAMES[selectedMonth.month - 1]}-${selectedMonth.year}.xlsx`
            );
        }
        setIsDownloading(false);
    };

    const submit = async () => {
        const fileProblem = uploadFileError(file);
        if (fileProblem || !file) {
            setError(fileProblem);
            return;
        }
        setError(null);
        setIsUploading(true);
        const { upload, fileError } = await uploadBonusIncentiveFile({
            userId: id,
            userType: role,
            month: selectedMonth.month,
            year: selectedMonth.year,
            file,
        });
        setIsUploading(false);
        if (fileError) {
            setError(fileError);
            return;
        }
        if (upload) onUploaded(upload);
    };

    return (
        <Modal
            title={<Typography.Text className="text-sm">Bulk Upload Bonus &amp; Incentives</Typography.Text>}
            open={open}
            onCancel={handleCancel}
            footer={null}
            destroyOnClose
        >
            <Typography.Text type="secondary" className="block mt-2">
                One-time payments for the selected month. They do not change the employee&apos;s CTC or salary
                structure.
            </Typography.Text>
            <Flex vertical gap={4} className="mt-4">
                <Typography.Text>Month</Typography.Text>
                <DatePicker
                    picker="month"
                    format="MMMM YYYY"
                    placeholder="Select month"
                    allowClear={false}
                    inputReadOnly
                    className="w-full"
                    value={pickerValue}
                    disabledDate={date => !isSelectable(date)}
                    onChange={value => {
                        if (!value || !isSelectable(value)) return;
                        setSelected(`${value.year()}-${value.month() + 1}`);
                        setError(null);
                    }}
                />
            </Flex>
            <Flex vertical className="mt-5">
                <Typography.Text>Upload Excel</Typography.Text>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx"
                    className="hidden"
                    onChange={event => {
                        const picked = event.currentTarget.files?.[0];
                        if (picked) {
                            setFile(picked);
                            setError(null);
                        }
                        // Lets the same file be picked again after fixing it in Excel.
                        event.currentTarget.value = '';
                    }}
                />
                <Button className="mt-4" icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>
                    Upload New
                </Button>
                {file && (
                    <Typography.Text type="secondary" className="mt-2">
                        {file.name}
                    </Typography.Text>
                )}
                {error && (
                    <Typography.Text type="danger" className="mt-1">
                        {error}
                    </Typography.Text>
                )}
            </Flex>
            <Flex gap={10} className="mt-4">
                <Button type="primary" danger loading={isUploading} onClick={submit}>
                    Submit
                </Button>
                <Button onClick={handleCancel}>Cancel</Button>
            </Flex>
            <Flex className="mt-3">
                <Typography.Link
                    onClick={downloadTemplate}
                    style={{ color: 'rgb(74, 222, 128)', display: 'inline-flex', gap: 5 }}
                >
                    {isDownloading ? <LoadingOutlined spin /> : <DownloadOutlined />}
                    Download Excel Template
                </Typography.Link>
            </Flex>
            <Typography.Text type="secondary" className="block mt-3 text-xs">
                Types: {PAYMENT_TYPE_OPTIONS.map(o => o.label).join(', ')}
            </Typography.Text>
        </Modal>
    );
};

export default BonusIncentiveBulkUploadModal;
