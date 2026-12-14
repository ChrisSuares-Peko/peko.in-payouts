import { PlusOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { Alert, Button, Empty } from 'antd';
import { useFormikContext } from 'formik';

import { FormDefinition, FormSection } from '@components/molecular/postpaidForm/types';

import SectionPanel from './SectionPanel';
import { UsageByField } from '../../../hooks/postpaid/useFormUsage';
import { emptySection, orphanQuestions } from '../../../utils/postpaid/formBuilder';
import { keyFromLabel } from '../../../utils/postpaid/ruleEngineForm';
import FieldArrayError from '../common/FieldArrayError';
import SectionCard from '../common/SectionCard';
import SortableList from '../common/SortableList';

type QuestionsEditorProps = {
    usage: UsageByField;
    isDisabled: boolean;
};

const QuestionsEditor = ({ usage, isDisabled }: QuestionsEditorProps) => {
    const { values, setFieldValue } = useFormikContext<FormDefinition>();
    const { sections } = values.layout;
    const orphans = orphanQuestions(values);
    const update = (next: FormSection[]) => setFieldValue('layout.sections', next);

    const addSection = () => {
        const taken = sections.map(section => section.key);
        const title = `Section ${sections.length + 1}`;
        update([...sections, { ...emptySection(), key: keyFromLabel(title, taken), title }]);
    };

    const removeSection = (index: number) => {
        const removed = sections[index];
        update(sections.filter((_, i) => i !== index));
        setFieldValue(
            'fields',
            values.fields.filter(field => field.section !== removed.key)
        );
    };

    return (
        <SectionCard
            title="Questions"
            icon={<UnorderedListOutlined />}
            subtitle="Grouped the way corporates see them. Drag to reorder inside a section."
            extra={
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    disabled={isDisabled}
                    onClick={addSection}
                >
                    Add section
                </Button>
            }
        >
            {orphans.length > 0 && (
                <Alert
                    type="warning"
                    showIcon
                    className="rounded-xl"
                    message={`${orphans.length} ${orphans.length === 1 ? 'question sits' : 'questions sit'} in a section that no longer exists: ${orphans
                        .map(item => item.field.label)
                        .join(', ')}.`}
                />
            )}
            {sections.length === 0 ? (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No sections yet. Add one before adding questions."
                />
            ) : (
                <SortableList
                    items={sections}
                    idOf={section => section.key || 'section'}
                    disabled={isDisabled}
                    gap={12}
                    onReorder={update}
                >
                    {(section, index) => (
                        <SectionPanel
                            index={index}
                            section={section}
                            usage={usage}
                            isDisabled={isDisabled}
                            onRemove={() => removeSection(index)}
                        />
                    )}
                </SortableList>
            )}
            <FieldArrayError name="layout.sections" />
            <FieldArrayError name="fields" />
        </SectionCard>
    );
};

export default QuestionsEditor;
