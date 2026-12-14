import { useMemo } from 'react';

import { Button, Flex, Typography } from 'antd';

import DocumentUploader from '@components/molecular/postpaidForm/DocumentUploader';
import { SectionCard, StatusTag } from '@components/molecular/postpaidUi';

import useApplicationDocuments from '../../hooks/useApplicationDocuments';
import useResubmitApplication from '../../hooks/useResubmitApplication';
import { PostpaidApplication } from '../../types';
import { uploadedByType } from '../../utils/applicationMeta';

type InfoRequestsCardProps = {
    application: PostpaidApplication;
    onChanged: () => void;
};

const InfoRequestsCard = ({ application, onChanged }: InfoRequestsCardProps) => {
    const documents = useApplicationDocuments({ applicationId: application.id, onChanged });
    const { resubmit, isSending } = useResubmitApplication({ onDone: onChanged });
    const uploaded = useMemo(() => uploadedByType(application), [application]);
    const slots = useMemo(
        () =>
            new Map(
                application.form.requiredDocuments.map(document => [
                    document.documentType,
                    document,
                ])
            ),
        [application.form.requiredDocuments]
    );
    const allReceived =
        application.requests.length > 0 &&
        application.requests.every(request => request.status === 'received');

    return (
        <SectionCard title="Requested by our team">
            <Flex vertical>
                {application.requests.map(request => {
                    const slot = slots.get(request.documentType);
                    const received = request.status === 'received';
                    return (
                        <Flex
                            key={request.id}
                            vertical
                            gap={12}
                            className="border-b border-lineLight py-4 first:pt-0"
                        >
                            <Flex
                                justify="space-between"
                                align="start"
                                wrap
                                className="gap-x-4 gap-y-2"
                            >
                                <Flex vertical className="min-w-0 flex-[1_1_320px]">
                                    <Typography.Text className="text-sm font-semibold leading-[22px] text-ink">
                                        <Typography.Text className="text-brandColor">
                                            *{' '}
                                        </Typography.Text>
                                        {request.title}
                                    </Typography.Text>
                                    {request.description && (
                                        <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                                            {request.description}
                                        </Typography.Text>
                                    )}
                                </Flex>
                                <StatusTag
                                    tone={received ? 'success' : 'warning'}
                                    label={received ? 'Received' : 'Requested'}
                                />
                            </Flex>
                            {slot && (
                                <DocumentUploader
                                    document={slot}
                                    uploadRules={application.form.layout.uploadRules}
                                    uploaded={uploaded[slot.documentType] ?? []}
                                    busy={Boolean(documents.busy[slot.documentType])}
                                    onUpload={documents.upload}
                                    onRemove={documents.remove}
                                />
                            )}
                        </Flex>
                    );
                })}
            </Flex>
            <Flex justify="end">
                <Button
                    type="primary"
                    size="large"
                    disabled={!allReceived}
                    loading={isSending}
                    onClick={() => resubmit(application.id)}
                >
                    Send documents
                </Button>
            </Flex>
        </SectionCard>
    );
};

export default InfoRequestsCard;
