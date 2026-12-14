import { useRef, useState } from 'react';

import { DownloadOutlined, LoadingOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Flex, Modal, Typography, theme } from 'antd';
import { Formik } from 'formik';

import { fileSchema } from '../../schema/bulkSchema';

type PayrollBulkUploadModalProps = {
    open: boolean;
    handleCancel: () => void;
    // Checks the file; the caller moves on to its Preview Bulk Upload page.
    onUpload: (file: File) => Promise<unknown>;
    onDownloadTemplate: () => void;
    isUploading?: boolean;
    isTemplateLoading?: boolean;
};

// The Payroll "Bulk Upload" popup — same look and flow as the employee Bulk Upload modal
// (components/modals/BulkUploadModal). Used by the attendance and public holiday uploads.
const PayrollBulkUploadModal = ({
    open,
    handleCancel,
    onUpload,
    onDownloadTemplate,
    isUploading = false,
    isTemplateLoading = false,
}: PayrollBulkUploadModalProps) => {
    const { token } = theme.useToken();
    const [fileName, setFileName] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    return (
        <Modal
            title={<Typography.Text className="text-sm">Bulk Upload</Typography.Text>}
            open={open}
            onCancel={handleCancel}
            footer={null}
            destroyOnClose
        >
            <Formik<{ file: File | null }>
                initialValues={{ file: null }}
                validationSchema={fileSchema}
                onSubmit={async values => {
                    if (!values.file) return;
                    await onUpload(values.file);
                }}
            >
                {({ setFieldValue, errors, handleSubmit, isSubmitting }) => (
                    <>
                        <Flex vertical className="mt-5">
                            <Typography.Text>Upload Excel</Typography.Text>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls"
                                className="hidden"
                                onChange={event => {
                                    const file = event.currentTarget.files?.[0];
                                    if (file) {
                                        setFieldValue('file', file);
                                        setFileName(file.name);
                                    }
                                    // Lets the same file be picked again after fixing it in Excel.
                                    event.currentTarget.value = '';
                                }}
                            />
                            <Button
                                className="mt-4"
                                icon={<UploadOutlined />}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                Upload New
                            </Button>
                            {fileName && (
                                <Typography.Text type="secondary" className="mt-2">
                                    {fileName}
                                </Typography.Text>
                            )}
                            {errors.file && (
                                <Typography.Text type="danger" className="mt-1">
                                    {errors.file as string}
                                </Typography.Text>
                            )}
                        </Flex>
                        <Flex gap={10} className="mt-4">
                            <Button
                                type="primary"
                                danger
                                loading={isSubmitting || isUploading}
                                onClick={() => handleSubmit()}
                            >
                                Submit
                            </Button>
                            <Button onClick={handleCancel}>Cancel</Button>
                        </Flex>
                        <Flex className="mt-3">
                            {/* Green, like the employee Bulk Upload modal's template link (theme success token). */}
                            <Typography.Link
                                onClick={onDownloadTemplate}
                                className="inline-flex gap-1"
                                style={{ color: token.colorSuccess }}
                            >
                                {isTemplateLoading ? (
                                    <LoadingOutlined spin />
                                ) : (
                                    <DownloadOutlined />
                                )}
                                Download Excel Template
                            </Typography.Link>
                        </Flex>
                    </>
                )}
            </Formik>
        </Modal>
    );
};

export default PayrollBulkUploadModal;
