import { Flex } from 'antd';

import FormRenderer from '@components/molecular/postpaidForm/FormRenderer';
import {
    DocumentHandlers,
    FormDefinition,
    FormValues,
} from '@components/molecular/postpaidForm/types';

import ApplyFooter from './ApplyFooter';
import Note from '../common/Note';

export const PREFILL_NOTE =
    'We’ve filled in what we already know from your Peko account. Check it and complete the rest.';

type StepFieldsProps = {
    definition: FormDefinition;
    step: 'business' | 'signatory';
    initialValues: FormValues;
    showPrefillNote: boolean;
    documents?: DocumentHandlers;
    isSaving: boolean;
    backLabel: string;
    onBack: () => void;
    onSave: (values: FormValues, goNext: boolean) => void;
};

const StepFields = ({
    definition,
    step,
    initialValues,
    showPrefillNote,
    documents,
    isSaving,
    backLabel,
    onBack,
    onSave,
}: StepFieldsProps) => (
    <Flex vertical gap={16}>
        {showPrefillNote && <Note message={PREFILL_NOTE} />}
        <FormRenderer
            definition={definition}
            step={step}
            initialValues={initialValues}
            documents={documents}
            footer={({ values, submit }) => (
                <ApplyFooter
                    backLabel={backLabel}
                    onBack={onBack}
                    onSaveDraft={() => onSave(values, false)}
                    primaryLabel="Continue"
                    onPrimary={submit}
                    isSaving={isSaving}
                />
            )}
            onContinue={values => onSave(values, true)}
        />
    </Flex>
);

export default StepFields;
