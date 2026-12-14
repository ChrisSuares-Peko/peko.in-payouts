import React from 'react';

import { DeleteOutlined, InboxOutlined, PaperClipOutlined } from '@ant-design/icons';
import { Button, Flex, Typography, Upload } from 'antd';
import type { RcFile } from 'antd/es/upload';

import { DocumentUpload } from '../../api/leaves';

const { Text } = Typography;

// A supporting document for leave (Apply / Edit / Change forms in ESS, HR Add leave): one PDF,
// JPG or PNG up to 5 MB, read as base64 in the browser and saved encrypted on the server.
// `existing`: the file the request already has (kept unless another is picked).

export const DOCUMENT_RULE = 'Upload a PDF, JPG or PNG up to 5 MB.';
const FORMATS: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
};
const MAX_BYTES = 5 * 1024 * 1024;

const readAsBase64 = (file: RcFile) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
            resolve(String(reader.result || '').replace(/^data:[^;]+;base64,/, ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

type Props = {
    value: DocumentUpload | null;
    onChange: (value: DocumentUpload | null) => void;
    existing?: { name: string } | null;
    hint?: string | null;
    onError: (message: string) => void;
    disabled?: boolean;
};

const LeaveDocumentPicker = ({
    value,
    onChange,
    existing = null,
    hint = null,
    onError,
    disabled = false,
}: Props) => {
    const beforeUpload = (file: RcFile) => {
        const format =
            FORMATS[file.type] || (/\.(pdf|jpe?g|png)$/i.exec(file.name)?.[1] || '').toLowerCase();
        if (!format || file.size > MAX_BYTES) {
            onError(DOCUMENT_RULE);
            return Upload.LIST_IGNORE;
        }
        readAsBase64(file)
            .then(base64 =>
                onChange({ base64, format: format === 'jpeg' ? 'jpg' : format, name: file.name })
            )
            .catch(() => onError('This file can’t be read. Try another one.'));
        return false;
    };

    const current = value?.name || existing?.name || null;
    return (
        <Flex vertical gap={6}>
            <Upload.Dragger
                accept=".pdf,.jpg,.jpeg,.png"
                multiple={false}
                showUploadList={false}
                beforeUpload={beforeUpload}
                disabled={disabled}
            >
                <p className="ant-upload-drag-icon !mb-1">
                    <InboxOutlined />
                </p>
                <p className="ant-upload-text !text-sm">
                    {current ? 'Click or drag to replace the file' : 'Click or drag a file here'}
                </p>
                <p className="ant-upload-hint !text-xs">
                    {hint ? `${hint} · ` : ''}
                    {DOCUMENT_RULE}
                </p>
            </Upload.Dragger>
            {current && (
                <Flex align="center" gap={6}>
                    <PaperClipOutlined className="text-titleText" />
                    <Text className="min-w-0 flex-1 truncate text-sm" title={current}>
                        {current}
                    </Text>
                    {value && (
                        <Button
                            type="text"
                            size="small"
                            icon={<DeleteOutlined />}
                            aria-label="Remove file"
                            onClick={() => onChange(null)}
                        />
                    )}
                </Flex>
            )}
        </Flex>
    );
};

/** Opens a downloaded document in a new tab. */
export const openDocumentBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
};

export default LeaveDocumentPicker;
