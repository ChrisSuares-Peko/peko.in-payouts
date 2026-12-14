import { Button, Flex } from 'antd';

import FormRenderer from '@components/molecular/postpaidForm/FormRenderer';
import { DocumentHandlers, FormDefinition } from '@components/molecular/postpaidForm/types';

import ApplyFooter from './ApplyFooter';
import Note from '../common/Note';

export const NO_DRAFT_NOTE =
    'Save your business details first so we can attach documents to your application.';

type StepDocumentsProps = {
    definition: FormDefinition;
    documents: DocumentHandlers;
    hasApplication: boolean;
    isSaving: boolean;
    onBack: () => void;
    onSaveDraft: () => void;
    onContinue: () => void;
};

const StepDocuments = ({
    definition,
    documents,
    hasApplication,
    isSaving,
    onBack,
    onSaveDraft,
    onContinue,
}: StepDocumentsProps) => (
    <Flex vertical gap={16}>
        {!hasApplication && (
            <Note
                tone="warning"
                message={NO_DRAFT_NOTE}
                action={
                    <Button size="small" onClick={onBack}>
                        Business details
                    </Button>
                }
            />
        )}
        <FormRenderer
            definition={definition}
            step="documents"
            documents={documents}
            footer={({ submit }) => (
                <ApplyFooter
                    backLabel="Back"
                    onBack={onBack}
                    onSaveDraft={hasApplication ? onSaveDraft : undefined}
                    primaryLabel="Continue"
                    onPrimary={submit}
                    isSaving={isSaving}
                />
            )}
            onContinue={onContinue}
        />
    </Flex>
);

export default StepDocuments;
