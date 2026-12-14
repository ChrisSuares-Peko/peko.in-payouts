import { ReactNode } from 'react';

import { DeleteOutlined, EyeOutlined, FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Typography, Upload } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';

import { PillTone } from '../../types';
import { DocumentUploadStatus, OnboardingDocument } from '../../types/onboarding';
import { ACCEPTED_DOCUMENT_EXTENSIONS, isDocumentDone } from '../../utils/onboarding';
import CtrlPayPill from '../common/CtrlPayPill';

const { Text } = Typography;

const STATUS_PILL: Record<DocumentUploadStatus, { label: string; tone: PillTone }> = {
    NOT_UPLOADED: { label: 'Not uploaded', tone: 'neutral' },
    PROCESSING: { label: 'Uploading', tone: 'info' },
    UPLOADED: { label: 'Uploaded', tone: 'success' },
    VERIFIED: { label: 'Verified', tone: 'success' },
    REJECTED: { label: 'Rejected', tone: 'danger' },
};

const STUCK_PILL: { label: string; tone: PillTone } = { label: 'Upload stuck', tone: 'warning' };

interface DocumentSlotCardProps {
    doc: OnboardingDocument;
    isSaving: boolean;
    disabled?: boolean;
    /** Upload has stayed in "Uploading" past the stuck threshold. */
    stuck?: boolean;
    extra?: ReactNode;
    onUpload: (fileName: string, file: File) => void;
    onAttach?: () => void;
    onWithdraw: (fileName: string) => void;
    onView: (fileName: string) => void;
}

const DocumentSlotCard = ({
    doc,
    isSaving,
    disabled = false,
    stuck = false,
    extra,
    onUpload,
    onAttach,
    onWithdraw,
    onView,
}: DocumentSlotCardProps) => {
    const done = isDocumentDone(doc);
    const rejected = doc.status === 'REJECTED';
    const isStuck = stuck && doc.status === 'PROCESSING';
    const pill = isStuck ? STUCK_PILL : STATUS_PILL[doc.status];
    const canWithdraw = doc.status === 'UPLOADED' || rejected;
    const viewable = doc.status !== 'NOT_UPLOADED';
    const attachButton = (
        <Button
            size="small"
            type={isStuck ? 'primary' : 'default'}
            icon={<UploadOutlined />}
            disabled={disabled || isSaving}
            onClick={onAttach}
            className="font-medium"
        >
            {doc.status === 'NOT_UPLOADED' ? 'Attach' : 'Replace'}
        </Button>
    );

    return (
        <div
            className={cn(
                'flex flex-col gap-2 rounded-xl border px-3 py-2.5',
                rejected && 'border-danger-border bg-danger-surface',
                isStuck && 'border-warning-border bg-warning-surface',
                !rejected && !isStuck && 'border-borderCard'
            )}
        >
            <div className="flex items-start gap-3">
                <span
                    className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-full bg-listBg text-sm',
                        done ? 'text-success' : 'text-textBody'
                    )}
                >
                    <FileTextOutlined />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Text
                        className="line-clamp-2 break-words text-xs font-medium text-textHeadings sm:text-sm"
                        title={doc.name}
                    >
                        {doc.name}
                    </Text>
                    <div className="flex min-w-0 items-center gap-2">
                        <CtrlPayPill label={pill.label} tone={pill.tone} />
                        {doc.uploadedFileName && (
                            <Text
                                className="min-w-0 truncate text-[11px] text-textGreyLight"
                                title={doc.uploadedFileName}
                            >
                                {doc.uploadedFileName}
                            </Text>
                        )}
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                    {viewable && (
                        <Button
                            size="small"
                            icon={<EyeOutlined />}
                            aria-label={`View ${doc.name}`}
                            onClick={() => onView(doc.fileName)}
                        />
                    )}
                    {doc.status !== 'VERIFIED' && (
                        <>
                            {onAttach ? (
                                attachButton
                            ) : (
                                <Upload
                                    accept={ACCEPTED_DOCUMENT_EXTENSIONS}
                                    showUploadList={false}
                                    disabled={disabled || isSaving}
                                    beforeUpload={file => {
                                        onUpload(doc.fileName, file);
                                        return false;
                                    }}
                                >
                                    {attachButton}
                                </Upload>
                            )}
                            {canWithdraw && (
                                <Button
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                    disabled={isSaving}
                                    aria-label={`Remove ${doc.name}`}
                                    onClick={() => onWithdraw(doc.fileName)}
                                />
                            )}
                        </>
                    )}
                </div>
            </div>
            {rejected && doc.remarks && (
                <Text className="text-xs font-medium text-danger">{doc.remarks}</Text>
            )}
            {isStuck && (
                <Text className="text-xs font-medium text-warning">
                    This upload is taking longer than expected. Tap Replace to upload the document
                    again.
                </Text>
            )}
            {extra}
        </div>
    );
};

export default DocumentSlotCard;
