import { Col, Row, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';
import { useFormikContext } from 'formik';

import { GstApplicationValues } from '../../types';
import { GST_DOCUMENT_TYPES, GstDocumentKey } from '../../utils/gstForm';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph, Text } = Typography;

interface GstDocumentsStepProps {
    values: GstApplicationValues;
    isUploadingDocument: Record<GstDocumentKey, boolean>;
    onFileSelect: (key: GstDocumentKey, vendorDocType: string) => (file: RcFile) => boolean;
    onRemove: (key: GstDocumentKey) => void;
}

// Step 4 — Documents. Business/address-proof documents for GST Registration (service 79's own
// vendor checklist — NOT personal KYC per Authorized Person, see the comment on
// GstApplicationValues.documents in types/index.ts). Only one is realistically applicable per
// business, so every card is individually optional; the step-level requirement (at least one
// upload) is enforced by gstDocumentsSchema and surfaced as a single message below the cards —
// not gated by `touched`, for the same reason noted in gstDocumentsSchema: Next's blanket
// setTouched(EMPTY_GST_VALUES keys) only marks the top-level `documents` key, which is enough
// here since the error itself lives at that same top-level path.
// Uses the same ObjectionDocumentUploadField ("Browse File" chip) UI as TAN Registration's
// documents step (ContactDetailsStep.tsx), laid out in the same two-column grid.
const GstDocumentsStep = ({
    values,
    isUploadingDocument,
    onFileSelect,
    onRemove,
}: GstDocumentsStepProps) => {
    const { errors, touched } = useFormikContext<GstApplicationValues>();
    const documentsError =
        touched.documents && typeof errors.documents === 'string' ? errors.documents : undefined;

    return (
        <div className="flex flex-col gap-4 w-full">
            <div>
                <Title level={4} className="!mb-1">
                    Documents
                </Title>
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    Upload at least one supporting document for your business
                </Paragraph>
            </div>

            <Row gutter={[16, 20]}>
                {GST_DOCUMENT_TYPES.map(({ key, vendorDocType, label }) => {
                    const uploaded = values.documents[key];
                    const isUploading = isUploadingDocument[key];
                    return (
                        <Col xs={24} sm={12} key={key}>
                            <ObjectionDocumentUploadField
                                label={label}
                                fileName={uploaded?.fileName}
                                isUploading={isUploading}
                                onFileSelect={(file) => onFileSelect(key, vendorDocType)(file as RcFile)}
                                onRemove={() => onRemove(key)}
                            />
                        </Col>
                    );
                })}
            </Row>

            {documentsError && (
                <Text type="danger" className="!text-xs">
                    {documentsError}
                </Text>
            )}
        </div>
    );
};

export default GstDocumentsStep;
