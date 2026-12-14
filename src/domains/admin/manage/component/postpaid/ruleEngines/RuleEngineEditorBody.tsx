import { Flex } from 'antd';
import { useFormikContext } from 'formik';

import EligibleServicesSection from './EligibleServicesSection';
import GuardrailsSection from './GuardrailsSection';
import RulesSection from './RulesSection';
import ScorecardSection from './ScorecardSection';
import TiersSection from './TiersSection';
import {
    LinkableField,
    RuleEngineFormValues,
    RuleEngineSection,
} from '../../../types/postpaid/ruleEngines';
import {
    CONFIG_SECTIONS,
    ConfigSection,
    SECTION_META,
} from '../../../utils/postpaid/ruleEngineForm';
import EditorSaveFooter from '../common/EditorSaveFooter';

type RuleEngineEditorBodyProps = {
    section: RuleEngineSection;
    fields: LinkableField[];
    isLocked: boolean;
    isSaving: boolean;
};

const ERROR_KEYS: Record<ConfigSection, keyof RuleEngineFormValues> = {
    scorecard: 'scorecard',
    tiers: 'tiers',
    rules: 'rules',
    guardrails: 'guardrails',
    services: 'eligibleServices',
};

export const invalidSectionsOf = (
    errors: Partial<Record<keyof RuleEngineFormValues, unknown>>,
    submitCount: number
): ConfigSection[] =>
    submitCount === 0
        ? []
        : CONFIG_SECTIONS.filter(section => errors[ERROR_KEYS[section]] !== undefined);

const RuleEngineEditorBody = ({
    section,
    fields,
    isLocked,
    isSaving,
}: RuleEngineEditorBodyProps) => {
    const { dirty, errors, submitCount, submitForm } = useFormikContext<RuleEngineFormValues>();
    const isDisabled = isLocked || isSaving;
    const invalid = invalidSectionsOf(errors, submitCount);

    return (
        <Flex vertical gap={16}>
            {section === 'scorecard' && (
                <ScorecardSection fields={fields} isDisabled={isDisabled} />
            )}
            {section === 'tiers' && <TiersSection isDisabled={isDisabled} />}
            {section === 'rules' && <RulesSection fields={fields} isDisabled={isDisabled} />}
            {section === 'guardrails' && (
                <GuardrailsSection fields={fields} isDisabled={isDisabled} />
            )}
            {section === 'services' && <EligibleServicesSection isDisabled={isDisabled} />}
            <EditorSaveFooter
                invalidLabels={invalid.map(key => SECTION_META[key].label)}
                dirty={dirty}
                isSaving={isSaving}
                isLocked={isLocked}
                onSave={() => submitForm()}
            />
        </Flex>
    );
};

export default RuleEngineEditorBody;
