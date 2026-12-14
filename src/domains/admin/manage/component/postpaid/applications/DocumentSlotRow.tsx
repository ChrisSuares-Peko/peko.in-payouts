import { PaperClipOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';
import { formatShortDate } from '@utils/dateFormat';

import { DOCUMENT_STATUS_META } from './statusMeta';
import { AdminApplicationDocument, AdminInfoRequest } from '../../../types/postpaid/applications';
import { DocumentSlot } from '../../../utils/postpaid/applicationReview';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type DocumentSlotRowProps = {
    slot: DocumentSlot;
    request?: AdminInfoRequest;
    canReview: boolean;
    isBusy: boolean;
    openingId: string | null;
    onView: (document: AdminApplicationDocument) => void;
    onVerify: (document: AdminApplicationDocument) => void;
    onReject: (document: AdminApplicationDocument) => void;
};

const FileMeta = ({ file }: { file: AdminApplicationDocument }) => {
    if (file.status === 'verified') {
        return (
            <Flex align="center" gap={4} wrap>
                <Text className="text-xs text-muted">· Verified by</Text>
                <AdminName
                    username={file.reviewedBy}
                    name={file.reviewedByName}
                    avatar={false}
                    className="text-xs"
                />
                <Text className="text-xs text-muted">, {formatShortDate(file.updatedAt)}</Text>
            </Flex>
        );
    }
    if (file.status === 'rejected') {
        return (
            <Text className="text-xs text-statusWarningText">
                · Rejected{file.remarks ? `: ${file.remarks}` : ''}
            </Text>
        );
    }
    return (
        <Text className="text-xs text-muted">· Uploaded {formatShortDate(file.uploadedAt)}</Text>
    );
};

const DocumentSlotRow = ({
    slot,
    request,
    canReview,
    isBusy,
    openingId,
    onView,
    onVerify,
    onReject,
}: DocumentSlotRowProps) => {
    const { definition, files, state } = slot;
    const meta = DOCUMENT_STATUS_META[state === 'toCheck' ? 'uploaded' : state];

    return (
        <Flex vertical gap={8} className="border-t border-borderDivider py-3 first:border-t-0">
            <Flex justify="space-between" align="center" gap={12} wrap>
                <Text className="text-sm font-medium text-textHeadings">{definition.label}</Text>
                <StatusTag tone={meta.tone} label={meta.label} />
            </Flex>
            {files.length === 0 && (
                <Text className="text-xs text-muted">
                    {definition.required ? 'Nothing uploaded' : 'Optional · nothing uploaded'}
                </Text>
            )}
            {files.map(file => (
                <Flex key={file.id} justify="space-between" align="center" gap={12} wrap>
                    <Flex align="center" gap={6} wrap className="min-w-0">
                        <PaperClipOutlined className="text-muted" />
                        <Text
                            ellipsis={{ tooltip: file.originalName ?? undefined }}
                            className="max-w-[260px] text-sm text-textBody"
                        >
                            {file.originalName || 'File'}
                        </Text>
                        <FileMeta file={file} />
                    </Flex>
                    <Flex gap={6} wrap>
                        <Button
                            size="small"
                            loading={openingId === file.id}
                            onClick={() => onView(file)}
                        >
                            View
                        </Button>
                        {canReview && file.status === 'uploaded' && (
                            <>
                                <Button
                                    size="small"
                                    danger
                                    disabled={isBusy}
                                    onClick={() => onReject(file)}
                                >
                                    Reject
                                </Button>
                                <Button
                                    size="small"
                                    type="primary"
                                    disabled={isBusy}
                                    onClick={() => onVerify(file)}
                                >
                                    Verify
                                </Button>
                            </>
                        )}
                    </Flex>
                </Flex>
            ))}
            {request && (
                <Text className="text-xs text-statusWarningText">
                    Requested {formatShortDate(request.requestedAt)}: {request.title}
                </Text>
            )}
        </Flex>
    );
};

export default DocumentSlotRow;
