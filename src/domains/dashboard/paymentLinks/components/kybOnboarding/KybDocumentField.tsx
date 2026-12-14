import {
    CheckCircleFilled,
    DeleteOutlined,
    LoadingOutlined,
    UploadOutlined,
} from '@ant-design/icons';
import { Button, Flex, Typography, Upload } from 'antd';

import formatBytes from '@domains/dashboard/globalBusinessSetup/utils/formatFileSize';

import type { KybChecklistDocument, KybUploadedDocument } from '../../types/kybTypes';

interface KybDocumentFieldProps {
    document: KybChecklistDocument;
    uploaded?: KybUploadedDocument;
    accept: string;
    uploading: boolean;
    removing: boolean;
    disabled: boolean;
    error: string | null;
    onUpload: (file: File) => void;
    onRemove: () => void;
}

const KybDocumentField = ({
    document,
    uploaded,
    accept,
    uploading,
    removing,
    disabled,
    error,
    onUpload,
    onRemove,
}: KybDocumentFieldProps) => {
    let fileText = 'Upload File';
    if (uploading) {
        fileText = 'Uploading…';
    } else if (uploaded) {
        fileText = `${uploaded.fileName || 'Uploaded file'} · ${formatBytes(uploaded.sizeBytes)}`;
    }

    return (
        <Flex
            vertical
            gap={4}
            data-testid={`kyb-document-${document.documentName}`}
            data-form-error={error ? 'true' : undefined}
        >
            <Flex vertical gap={2} className="mb-1">
                <Typography.Text className="text-[13px] font-medium text-[#344054]">
                    {document.label}
                    {document.required && <span className="ml-1 text-[#FF4D4F]">*</span>}
                </Typography.Text>
                <Typography.Text className="text-[11px] leading-4 text-[#98A2B3]">
                    {[document.hint, `Up to ${formatBytes(document.maxBytes)}`]
                        .filter(Boolean)
                        .join(' · ')}
                </Typography.Text>
            </Flex>
            <Flex
                align="center"
                gap={10}
                className={`rounded-lg border border-solid px-3 py-1.5 ${
                    error ? 'border-[#FF4D4F]' : 'border-[#D0D5DD]'
                }`}
            >
                <Flex align="center" gap={6} className="min-w-0 flex-1">
                    {uploading && <LoadingOutlined className="text-[13px] text-brandColor" />}
                    {!uploading && uploaded && (
                        <CheckCircleFilled className="text-[13px] text-[#12B76A]" />
                    )}
                    <Typography.Text ellipsis className="!text-[13px] !text-[#667085]">
                        {fileText}
                    </Typography.Text>
                </Flex>
                <Upload
                    accept={accept}
                    maxCount={1}
                    showUploadList={false}
                    disabled={disabled}
                    beforeUpload={file => {
                        onUpload(file);
                        return Upload.LIST_IGNORE;
                    }}
                >
                    <Button
                        size="small"
                        icon={<UploadOutlined />}
                        loading={uploading}
                        disabled={disabled}
                    >
                        Browse File
                    </Button>
                </Upload>
                {uploaded && (
                    <Button
                        size="small"
                        danger
                        type="text"
                        icon={<DeleteOutlined />}
                        loading={removing}
                        disabled={disabled}
                        onClick={onRemove}
                        aria-label={`Remove ${document.label}`}
                    />
                )}
            </Flex>
            {error && (
                <Typography.Text type="danger" className="text-xs">
                    {error}
                </Typography.Text>
            )}
        </Flex>
    );
};

export default KybDocumentField;
