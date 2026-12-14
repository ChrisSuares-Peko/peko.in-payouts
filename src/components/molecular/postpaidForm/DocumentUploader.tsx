import { useState } from 'react';

import { CloseOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Flex, Typography, Upload } from 'antd';
import { RcFile } from 'antd/es/upload';

import { FormDocumentDefinition, UploadRules, UploadedFile, UploadedFilePayload } from './types';
import { StatusTone } from '../postpaidUi/statusTone';
import StatusTag from '../statusTag/StatusTag';

type DocumentUploaderProps = {
    document: FormDocumentDefinition;
    uploadRules: UploadRules;
    uploaded: UploadedFile[];
    busy?: boolean;
    disabled?: boolean;
    onUpload: (
        document: FormDocumentDefinition,
        file: UploadedFilePayload
    ) => void | Promise<unknown>;
    onRemove?: (document: FormDocumentDefinition, file: UploadedFile) => void;
};

export const FILE_STATUS_META: Record<UploadedFile['status'], { label: string; tone: StatusTone }> =
    {
        uploaded: { label: 'Uploaded', tone: 'success' },
        verified: { label: 'Verified', tone: 'success' },
        rejected: { label: 'Needs attention', tone: 'warning' },
    };

const extensionOf = (name: string) =>
    name.includes('.') ? `.${name.split('.').pop()!.toLowerCase()}` : '';

export const checkFile = (
    file: { name: string; size: number },
    rules: UploadRules
): string | null => {
    const extension = extensionOf(file.name);
    if (!rules.accept.map(item => item.toLowerCase()).includes(extension)) {
        return `This file type is not allowed. Allowed: ${rules.accept.join(', ')}.`;
    }
    if (file.size > rules.maxSizeMb * 1024 * 1024)
        return `The file is larger than ${rules.maxSizeMb} MB.`;
    if (file.size === 0) return 'The file is empty.';
    return null;
};

export const readAsBase64 = (file: Blob) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

const hintOf = (document: FormDocumentDefinition, rules: UploadRules) =>
    document.hint ??
    `${rules.accept.map(item => item.replace('.', '').toUpperCase()).join(', ')} up to ${rules.maxSizeMb} MB${document.multiple ? ' each' : ''}.`;

const DocumentUploader = ({
    document,
    uploadRules,
    uploaded,
    busy = false,
    disabled = false,
    onUpload,
    onRemove,
}: DocumentUploaderProps) => {
    const [error, setError] = useState<string | null>(null);
    const hasFile = uploaded.length > 0;

    const beforeUpload = async (file: RcFile) => {
        const problem = checkFile(file, uploadRules);
        setError(problem);
        if (problem) return Upload.LIST_IGNORE;
        const base64 = await readAsBase64(file);
        await onUpload(document, {
            base64,
            format: extensionOf(file.name).slice(1),
            name: file.name,
        });
        return Upload.LIST_IGNORE;
    };

    const uploadProps = {
        accept: uploadRules.accept.join(','),
        multiple: Boolean(document.multiple),
        showUploadList: false,
        disabled: disabled || busy,
        beforeUpload,
    };

    return (
        <Flex vertical gap={8}>
            {uploaded.length > 0 && (
                <Flex vertical>
                    {uploaded.map(file => {
                        const meta = FILE_STATUS_META[file.status];
                        return (
                            <Flex key={file.id} vertical gap={2} className="px-1 py-1">
                                <Flex align="center" gap={8}>
                                    <Typography.Text className="min-w-0 flex-1 text-sm leading-[22px] text-ink">
                                        {file.originalName}
                                    </Typography.Text>
                                    <StatusTag tone={meta.tone} label={meta.label} />
                                    {onRemove && (
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<CloseOutlined />}
                                            aria-label={`Remove ${file.originalName}`}
                                            disabled={disabled || busy}
                                            onClick={() => onRemove(document, file)}
                                        />
                                    )}
                                </Flex>
                                {file.status === 'rejected' && file.rejectReason && (
                                    <Typography.Text className="text-sm text-statusWarningText">
                                        {file.rejectReason}
                                    </Typography.Text>
                                )}
                            </Flex>
                        );
                    })}
                </Flex>
            )}
            {document.multiple ? (
                <Upload.Dragger
                    {...uploadProps}
                    className="postpaid-dropzone"
                    style={{ borderRadius: 12, background: '#FAFAFA' }}
                >
                    <Flex vertical align="center" gap={8} className="px-4 py-2">
                        <Typography.Text className="text-base leading-6 text-ink">
                            Click or drag files here to upload
                        </Typography.Text>
                        <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                            {hintOf(document, uploadRules)}
                        </Typography.Text>
                    </Flex>
                </Upload.Dragger>
            ) : (
                <Flex align="center" gap={12} wrap>
                    <Upload {...uploadProps}>
                        <Button icon={<UploadOutlined />} loading={busy} disabled={disabled}>
                            {hasFile ? 'Replace' : 'Upload'}
                        </Button>
                    </Upload>
                    <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                        {hintOf(document, uploadRules)}
                    </Typography.Text>
                </Flex>
            )}
            {error && (
                <Typography.Text className="text-sm text-errorTextRed">{error}</Typography.Text>
            )}
        </Flex>
    );
};

export default DocumentUploader;
