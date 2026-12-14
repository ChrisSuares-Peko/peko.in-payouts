import { Flex, Skeleton, Typography } from 'antd';

import { VendorServiceDocument } from '../../apis';
import { UploadedServiceDocument } from '../../types/peopleKyc';
import { isDocumentRequired } from '../../utils/virtualOfficeForm';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

interface VirtualOfficeDocumentsProps {
    entityType: string;
    vendorDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    uploadedDocuments: Record<string, UploadedServiceDocument>;
    uploadingDocNids: Record<string, boolean>;
    documentErrors: Record<string, string>;
    onFileSelect: (doc: VendorServiceDocument, file: File) => void;
}

// One field per vendor-configured paper; only the doc §9 constitution proof is forced.
const VirtualOfficeDocuments = ({
    entityType,
    vendorDocuments,
    isLoadingDocuments,
    uploadedDocuments,
    uploadingDocNids,
    documentErrors,
    onFileSelect,
}: VirtualOfficeDocumentsProps) => {
    if (isLoadingDocuments) return <Skeleton active paragraph={{ rows: 3 }} />;
    if (vendorDocuments.length === 0) return null;

    return (
        <Flex vertical gap={16}>
            <Text strong className="!text-[16px]">
                Documents
            </Text>
            {vendorDocuments.map((doc) => {
                const nid = String(doc.document_Nid);
                return (
                    <ObjectionDocumentUploadField
                        key={nid}
                        label={doc.doc_name}
                        required={isDocumentRequired(doc, entityType)}
                        fileName={uploadedDocuments[nid]?.fileName}
                        isUploading={uploadingDocNids[nid]}
                        error={documentErrors[nid]}
                        onFileSelect={(file) => onFileSelect(doc, file)}
                        onRemove={() => {}}
                    />
                );
            })}
        </Flex>
    );
};

export default VirtualOfficeDocuments;
