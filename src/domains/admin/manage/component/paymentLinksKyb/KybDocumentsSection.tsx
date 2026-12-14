import { DownloadOutlined, EyeOutlined } from '@ant-design/icons';
import { Button, Flex, Tag, Typography } from 'antd';

import formatBytes from '@domains/dashboard/globalBusinessSetup/utils/formatFileSize';
import { formattedDateOnly } from '@utils/dateFormat';

import KybSection from './KybSection';
import { KybDocumentAction } from '../../hooks/paymentLinksKyb/usePaymentLinksKybApplication';
import { PaymentLinksKybDocument } from '../../types/paymentLinksKyb';

interface KybDocumentsSectionProps {
    documents: PaymentLinksKybDocument[];
    busyKey: string | null;
    onOpen: (kybDocument: PaymentLinksKybDocument, action: KybDocumentAction) => void;
}

const KybDocumentsSection = ({ documents, busyKey, onOpen }: KybDocumentsSectionProps) => (
    <KybSection title="Documents" helper="Check every document before you send the application on.">
        {documents.length === 0 ? (
            <Typography.Text className="text-sm text-textGreyLight">
                The corporate has not chosen an entity type yet, so there are no documents.
            </Typography.Text>
        ) : (
            <Flex vertical>
                {documents.map(kybDocument => {
                    const { documentName, label, required, uploaded } = kybDocument;
                    return (
                        <Flex
                            key={documentName}
                            justify="space-between"
                            align="center"
                            gap={12}
                            wrap
                            className="border-b border-borderDivider py-3 last:border-b-0"
                            data-testid={`kyb-admin-document-${documentName}`}
                        >
                            <Flex vertical gap={2} className="min-w-0 flex-1">
                                <Flex align="center" gap={8} wrap>
                                    <Typography.Text className="text-sm font-medium text-textHeadings">
                                        {label}
                                    </Typography.Text>
                                    {!required && (
                                        <Tag bordered={false} className="!m-0">
                                            Optional
                                        </Tag>
                                    )}
                                </Flex>
                                {uploaded ? (
                                    <Typography.Text className="text-xs text-textGreyLight">
                                        {[
                                            uploaded.fileName || 'Uploaded file',
                                            formatBytes(uploaded.sizeBytes),
                                            formattedDateOnly(new Date(uploaded.uploadedAt)),
                                        ].join(' · ')}
                                    </Typography.Text>
                                ) : (
                                    <Typography.Text
                                        type={required ? 'danger' : 'secondary'}
                                        className="text-xs"
                                    >
                                        Not uploaded
                                    </Typography.Text>
                                )}
                            </Flex>
                            {uploaded && (
                                <Flex gap={8}>
                                    <Button
                                        size="small"
                                        icon={<EyeOutlined />}
                                        loading={busyKey === `view:${documentName}`}
                                        disabled={busyKey !== null}
                                        aria-label={`View ${label}`}
                                        onClick={() => onOpen(kybDocument, 'view')}
                                    >
                                        View
                                    </Button>
                                    <Button
                                        size="small"
                                        icon={<DownloadOutlined />}
                                        loading={busyKey === `download:${documentName}`}
                                        disabled={busyKey !== null}
                                        aria-label={`Download ${label}`}
                                        onClick={() => onOpen(kybDocument, 'download')}
                                    >
                                        Download
                                    </Button>
                                </Flex>
                            )}
                        </Flex>
                    );
                })}
            </Flex>
        )}
    </KybSection>
);

export default KybDocumentsSection;
