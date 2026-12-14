import { FileProtectOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Empty } from 'antd';
import { useFormikContext } from 'formik';

import { FormDefinition, FormDocumentDefinition } from '@components/molecular/postpaidForm/types';

import DocumentSlotCard from './DocumentSlotCard';
import { emptyDocument } from '../../../utils/postpaid/formBuilder';
import FieldArrayError from '../common/FieldArrayError';
import SectionCard from '../common/SectionCard';
import SortableList from '../common/SortableList';

type DocumentsEditorProps = {
    isDisabled: boolean;
};

const DocumentsEditor = ({ isDisabled }: DocumentsEditorProps) => {
    const { values, setFieldValue } = useFormikContext<FormDefinition>();
    const documents = values.requiredDocuments;
    const update = (next: FormDocumentDefinition[]) => setFieldValue('requiredDocuments', next);

    return (
        <SectionCard
            title="Required documents"
            icon={<FileProtectOutlined />}
            subtitle="One slot per document, in the order corporates see them. Write {period} in a description to show the computed month range."
            extra={
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    disabled={isDisabled}
                    onClick={() => update([...documents, emptyDocument()])}
                >
                    Add document
                </Button>
            }
        >
            {documents.length === 0 ? (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No document slots yet. Add the files corporates must upload."
                />
            ) : (
                <SortableList
                    items={documents}
                    idOf={document => document.documentType || 'document'}
                    disabled={isDisabled}
                    gap={12}
                    onReorder={update}
                >
                    {(document, index) => (
                        <DocumentSlotCard
                            index={index}
                            document={document}
                            isDisabled={isDisabled}
                            onRemove={() => update(documents.filter((item, i) => i !== index))}
                        />
                    )}
                </SortableList>
            )}
            <FieldArrayError name="requiredDocuments" />
        </SectionCard>
    );
};

export default DocumentsEditor;
