import { Flex, Skeleton, Typography } from 'antd';

import { PeopleKycDocuments } from '../../hooks/usePeopleKycDocuments';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

// One block per person needing KYC, one field per required paper. Shared by govt service filings.
const PeopleKycDocumentsSection = ({ peopleDocuments, title }: { peopleDocuments: PeopleKycDocuments; title: string }) => {
    const { people, isLoading, uploading, errors, docKey, handleUpload } = peopleDocuments;
    if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} />;
    if (people.length === 0) return null;

    return (
        <Flex vertical gap={16}>
            <Text strong className="!text-[16px]">
                {title}
            </Text>
            {people.map((person) => (
                <Flex key={person.peopleId} vertical gap={12}>
                    <Text className="!text-[14px] !text-[#475569]">{person.name}</Text>
                    {person.documents.map((doc) => {
                        const key = docKey(person.peopleId, doc);
                        return (
                            <ObjectionDocumentUploadField
                                key={key}
                                label={doc.documentType}
                                required
                                fileName={doc.fileName ?? (doc.docLink ? 'Uploaded' : undefined)}
                                isUploading={uploading[key]}
                                error={errors[key]}
                                onFileSelect={(file) => handleUpload(person.peopleId, doc, file)}
                                onRemove={() => {}}
                            />
                        );
                    })}
                </Flex>
            ))}
        </Flex>
    );
};

export default PeopleKycDocumentsSection;
