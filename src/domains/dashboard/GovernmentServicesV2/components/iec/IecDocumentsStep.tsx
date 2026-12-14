import { Flex, Skeleton, Typography } from 'antd';

import { VendorServiceDocument } from '../../apis';
import { UploadedVendorDocument } from '../../hooks/useIecApplicationData';
import { groupIecDocumentsForEntityType } from '../../utils/iecForm';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

interface IecDocumentsStepProps {
    vendorDocuments: VendorServiceDocument[];
    entityType?: string;
    isLoadingDocuments: boolean;
    uploadedDocuments: Record<string, UploadedVendorDocument>;
    uploadingDocNids: Record<string, boolean>;
    documentErrors: Record<string, string>;
    onFileSelect: (doc: VendorServiceDocument, file: File) => void;
    onRemove: (doc: VendorServiceDocument) => void;
}


const IecDocumentsStep = ({
    vendorDocuments,
    entityType,
    isLoadingDocuments,
    uploadedDocuments,
    uploadingDocNids,
    documentErrors,
    onFileSelect,
    onRemove,
}: IecDocumentsStepProps) => {
    if (isLoadingDocuments) {
        return <Skeleton active paragraph={{ rows: 4 }} />;
    }

    const documentGroups = groupIecDocumentsForEntityType(vendorDocuments, entityType);

    return (
        <Flex vertical gap={20}>
            {documentGroups.map((group) => {
                const isOrGroup = group.options.length > 1;
                return (
                    <Flex key={group.key} vertical gap={12}>
                        {isOrGroup && (
                            <Text className="!text-[14px] !text-[rgba(0,0,0,0.85)]">
                                {group.label}
                                <span className="text-[#ff4f4f]"> *</span>
                                <span className="!text-[13px] !text-[#8c8c8c]"> (upload any one)</span>
                            </Text>
                        )}
                        <Flex vertical gap={16}>
                            {group.options.map((doc) => {
                                const nid = String(doc.document_Nid);
                                return (
                                    <ObjectionDocumentUploadField
                                        key={nid}
                                        label={doc.doc_name}
                                        required={!isOrGroup}
                                        fileName={uploadedDocuments[nid]?.fileName}
                                        isUploading={uploadingDocNids[nid]}
                                        error={documentErrors[nid]}
                                        onFileSelect={(file) => onFileSelect(doc, file)}
                                        onRemove={() => onRemove(doc)}
                                    />
                                );
                            })}
                        </Flex>
                    </Flex>
                );
            })}
        </Flex>
    );
};

export default IecDocumentsStep;
