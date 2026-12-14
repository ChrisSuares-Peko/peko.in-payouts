import { Flex, Skeleton, Typography } from 'antd';

import { PeopleKycDocument } from '../../apis';
import { UploadedVendorDocument } from '../../hooks/useIecApplicationData';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

interface IecKycDocumentsStepProps {
    authorizedPersonLabel: string;
    kycDocFields: PeopleKycDocument[];
    isLoadingKycDocFields: boolean;
    uploadedKycDocuments: Record<string, UploadedVendorDocument>;
    uploadingKycDocNids: Record<string, boolean>;
    kycDocumentErrors: Record<string, string>;
    onFileSelect: (doc: PeopleKycDocument, file: File) => void;
    onRemove: (doc: PeopleKycDocument) => void;
}

const IecKycDocumentsStep = ({
    authorizedPersonLabel,
    kycDocFields,
    isLoadingKycDocFields,
    uploadedKycDocuments,
    uploadingKycDocNids,
    kycDocumentErrors,
    onFileSelect,
    onRemove,
}: IecKycDocumentsStepProps) => {
    if (!authorizedPersonLabel) {
        return <Text type="secondary">Please select an authorized person on the Application Details step first.</Text>;
    }

    if (isLoadingKycDocFields) {
        return <Skeleton active paragraph={{ rows: 4 }} />;
    }

    if (kycDocFields.length === 0) {
        return <Text type="secondary">No KYC documents are required for {authorizedPersonLabel}.</Text>;
    }

    return (
        <Flex vertical gap={16}>
            <Text strong className="!text-[16px]">
                Director Documents
                <Text className="!text-[13px] !font-normal !text-[#8c8c8c]"> (optional)</Text>
            </Text>
            {kycDocFields.map((doc) => {
                const nid = String(doc.document_Nid);
                return (
                    <ObjectionDocumentUploadField
                        key={nid}
                        label={doc.doc_name}
                        required={false}
                        fileName={uploadedKycDocuments[nid]?.fileName}
                        isUploading={uploadingKycDocNids[nid]}
                        error={kycDocumentErrors[nid]}
                        onFileSelect={(file) => onFileSelect(doc, file)}
                        onRemove={() => onRemove(doc)}
                    />
                );
            })}
        </Flex>
    );
};

export default IecKycDocumentsStep;
