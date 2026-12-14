import { PaperClipOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';

import DocumentUploader from './DocumentUploader';
import { fillPeriod } from './formHelpers';
import { DocumentHandlers, FormDocumentDefinition, UploadRules, UploadedFile } from './types';
import Note from '../postpaidUi/Note';
import SectionCard from '../postpaidUi/SectionCard';
import { StatusTone } from '../postpaidUi/statusTone';
import StatusTag from '../statusTag/StatusTag';

type DocumentSlotListProps = {
    documents: FormDocumentDefinition[];
    uploadRules: UploadRules;
    title?: string;
    intro?: string;
    handlers?: DocumentHandlers;
};

export const slotStatus = (files: UploadedFile[]): { label: string; tone: StatusTone } => {
    if (!files.length) return { label: 'Not uploaded', tone: 'neutral' };
    if (files.some(file => file.status === 'rejected'))
        return { label: 'Needs attention', tone: 'warning' };
    return { label: 'Uploaded', tone: 'success' };
};

const DocumentSlotList = ({
    documents,
    uploadRules,
    title = 'Documents',
    intro,
    handlers,
}: DocumentSlotListProps) => (
    <SectionCard title={title} gap={8}>
        {intro && <Note message={intro} />}
        <Flex vertical>
            {documents.map(document => {
                const files = handlers?.uploaded[document.documentType] ?? [];
                const status = slotStatus(files);
                return (
                    <Flex
                        key={document.documentType}
                        vertical
                        gap={12}
                        className="border-b border-lineLight py-4"
                    >
                        <Flex
                            justify="space-between"
                            align="start"
                            wrap
                            className="gap-x-4 gap-y-2"
                        >
                            <Flex vertical className="min-w-0 flex-[1_1_320px]">
                                <Typography.Text className="text-sm font-semibold leading-[22px] text-ink">
                                    {document.required && (
                                        <Typography.Text className="text-brandColor">
                                            *{' '}
                                        </Typography.Text>
                                    )}
                                    {document.label}
                                </Typography.Text>
                                {document.description && (
                                    <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                                        {fillPeriod(document.description, document.period)}
                                    </Typography.Text>
                                )}
                            </Flex>
                            <StatusTag tone={status.tone} label={status.label} />
                        </Flex>
                        {handlers ? (
                            <DocumentUploader
                                document={document}
                                uploadRules={uploadRules}
                                uploaded={files}
                                busy={handlers.busy?.[document.documentType]}
                                disabled={handlers.disabled}
                                onUpload={handlers.onUpload}
                                onRemove={handlers.onRemove}
                            />
                        ) : (
                            <Flex align="center" gap={12} wrap>
                                <Button
                                    icon={
                                        document.multiple ? (
                                            <PaperClipOutlined />
                                        ) : (
                                            <UploadOutlined />
                                        )
                                    }
                                    disabled
                                >
                                    {document.multiple ? 'Add files' : 'Upload'}
                                </Button>
                                <Typography.Text className="text-sm text-inkMuted">
                                    {document.hint ??
                                        `${uploadRules.accept.join(', ')} up to ${uploadRules.maxSizeMb} MB${document.multiple ? ' each' : ''}`}
                                </Typography.Text>
                            </Flex>
                        )}
                    </Flex>
                );
            })}
        </Flex>
    </SectionCard>
);

export default DocumentSlotList;
