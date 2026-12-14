import { Flex, Skeleton, Typography } from 'antd';

import { StartupIndiaPeopleDocuments as PeopleDocuments } from '../../hooks/useStartupIndiaPeopleDocuments';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

// The Authorized Person's block, one field per required KYC paper.
const StartupIndiaPeopleDocuments = ({ peopleDocuments }: { peopleDocuments: PeopleDocuments }) => {
    const { people, isLoading, uploading, errors, docKey, handleUpload, removeDocument } = peopleDocuments;
    if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} />;
    if (people.length === 0) return null;

    return (
        <Flex vertical gap={16}>
            <Text strong className="!text-[16px]">
                Authorised Person KYC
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
                                onRemove={() => removeDocument(person.peopleId, doc)}
                            />
                        );
                    })}
                </Flex>
            ))}
        </Flex>
    );
};

export default StartupIndiaPeopleDocuments;
