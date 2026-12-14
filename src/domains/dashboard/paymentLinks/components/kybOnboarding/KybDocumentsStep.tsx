import { useMemo, useState } from 'react';

import { ArrowRightOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Form, Row, Typography } from 'antd';
import { Formik } from 'formik';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import formatBytes from '@domains/dashboard/globalBusinessSetup/utils/formatFileSize';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import KybDocumentField from './KybDocumentField';
import KybField from './KybField';
import type { KybOnboardingController } from '../../hooks/useKybOnboarding';
import { kybFieldsSchema } from '../../schema/kybSchema';
import type {
    KybBusinessTypeOption,
    KybChecklistDocument,
    KybFieldValues,
    KybStatus,
} from '../../types/kybTypes';
import {
    acceptAttribute,
    kybFileError,
    missingRequiredDocuments,
    scrollToFirstError,
    toPayload,
    uploadedBytes,
} from '../../utils/kyb';

interface KybDocumentsStepProps {
    status: KybStatus;
    businessType: KybBusinessTypeOption;
    initialValues: KybFieldValues;
    acceptedFormats: string[];
    kyb: KybOnboardingController;
    onBack: (values: KybFieldValues) => void;
}

const KybDocumentsStep = ({
    status,
    businessType,
    initialValues,
    acceptedFormats,
    kyb,
    onBack,
}: KybDocumentsStepProps) => {
    const dispatch = useAppDispatch();
    const { busyKey, uploadDocument, removeDocument, submit } = kyb;
    const [attempted, setAttempted] = useState(false);
    const [pendingDetails, setPendingDetails] = useState<KybFieldValues | null>(null);

    const { documents, documentFields } = businessType;
    const { maxTotalBytes } = status;
    const schema = useMemo(() => kybFieldsSchema(documentFields), [documentFields]);

    const usedBytes = uploadedBytes(documents, status.documents);
    const overLimit = usedBytes > maxTotalBytes;
    const missing = new Set(
        missingRequiredDocuments(documents, status.documents).map(document => document.documentName)
    );
    const busy = busyKey !== null;
    const accept = acceptAttribute(acceptedFormats);

    const handleUpload = (document: KybChecklistDocument, file: File) => {
        const error = kybFileError({
            file,
            document,
            documents,
            uploaded: status.documents,
            acceptedFormats,
            maxTotalBytes,
        });
        if (error) {
            dispatch(showToast({ variant: 'error', description: error }));
            return;
        }
        uploadDocument(document.documentName, file);
    };

    const handleActivate = (values: KybFieldValues) => {
        if (missing.size > 0 || overLimit) return;
        setPendingDetails(toPayload(documentFields, values));
    };

    const confirmSubmit = async () => {
        if (!pendingDetails) return;
        await submit(pendingDetails);
        setPendingDetails(null);
    };

    return (
        <>
            <Formik<KybFieldValues>
                initialValues={initialValues}
                validationSchema={schema}
                onSubmit={handleActivate}
            >
                {({ submitForm, values }) => (
                    <Form
                        layout="vertical"
                        className="mt-2"
                        onFinish={async () => {
                            setAttempted(true);
                            await submitForm();
                            scrollToFirstError();
                        }}
                    >
                        <Flex vertical gap={20}>
                            <Flex
                                justify="space-between"
                                align="center"
                                className="rounded-lg bg-[#F8FAFC] px-3 py-2"
                            >
                                <Typography.Text className="text-[12px] text-[#667085]">
                                    Total documents size
                                </Typography.Text>
                                <Typography.Text
                                    className={`text-[12px] font-medium ${
                                        overLimit ? '!text-[#FF4D4F]' : 'text-[#344054]'
                                    }`}
                                >
                                    {formatBytes(usedBytes)} / {formatBytes(maxTotalBytes)}
                                </Typography.Text>
                            </Flex>
                            {overLimit && (
                                <Typography.Text type="danger" className="text-xs">
                                    Your documents are over the total size limit. Replace the
                                    largest ones with smaller scans.
                                </Typography.Text>
                            )}
                            <Row gutter={[24, 18]}>
                                {documents.map(document => (
                                    <Col key={document.documentName} xs={24} lg={12}>
                                        <KybDocumentField
                                            document={document}
                                            uploaded={status.documents[document.documentName]}
                                            accept={accept}
                                            uploading={
                                                busyKey === `upload:${document.documentName}`
                                            }
                                            removing={busyKey === `remove:${document.documentName}`}
                                            disabled={busy}
                                            error={
                                                attempted && missing.has(document.documentName)
                                                    ? `Please upload the ${document.label}`
                                                    : null
                                            }
                                            onUpload={file => handleUpload(document, file)}
                                            onRemove={() => removeDocument(document.documentName)}
                                        />
                                    </Col>
                                ))}
                            </Row>
                            {documentFields.length > 0 && (
                                <Row gutter={[24, 0]}>
                                    {documentFields.map(field => (
                                        <Col key={field.name} xs={24} lg={12}>
                                            <KybField field={field} disabled={busy} />
                                        </Col>
                                    ))}
                                </Row>
                            )}
                        </Flex>
                        <Flex
                            justify="end"
                            gap={12}
                            className={documentFields.length > 0 ? 'mt-2' : 'mt-6'}
                        >
                            <Button
                                onClick={() => onBack(values)}
                                disabled={busy}
                                className="!h-10 !border-brandColor !px-6 !text-brandColor"
                            >
                                Back
                            </Button>
                            <Button
                                type="primary"
                                htmlType="submit"
                                disabled={busy}
                                className="!h-10 !border-0 !bg-brandColor !px-6 font-semibold hover:!bg-brandColor/90"
                            >
                                Activate Now <ArrowRightOutlined />
                            </Button>
                        </Flex>
                    </Form>
                )}
            </Formik>
            <ConfirmationModal
                isOpen={pendingDetails !== null}
                title="Submit your business verification?"
                description="You will not be able to change your details or documents while they are being reviewed."
                okText="Submit"
                isLoading={busyKey === 'submit'}
                handleCancel={() => setPendingDetails(null)}
                handleSubmit={confirmSubmit}
            />
        </>
    );
};

export default KybDocumentsStep;
