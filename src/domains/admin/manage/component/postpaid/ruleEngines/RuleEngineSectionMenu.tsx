import { SECTION_ICONS } from './sectionIcons';
import { RuleEngineConfig, RuleEngineSection } from '../../../types/postpaid/ruleEngines';
import { CONFIG_SECTIONS, SECTION_META } from '../../../utils/postpaid/ruleEngineForm';
import EditorSectionMenu from '../common/EditorSectionMenu';

type RuleEngineSectionMenuProps = {
    active: RuleEngineSection;
    invalid: RuleEngineSection[];
    dirty: boolean;
    config: RuleEngineConfig | null;
    onChange: (section: RuleEngineSection) => void;
};

const ORDER: RuleEngineSection[] = [...CONFIG_SECTIONS, 'publish'];

const countsOf = (config: RuleEngineConfig | null): Partial<Record<RuleEngineSection, number>> =>
    config
        ? {
              scorecard: config.scorecard.length,
              tiers: config.tiers.length,
              rules: (config.rules ?? []).length,
              services: config.eligibleServices?.length,
          }
        : {};

const RuleEngineSectionMenu = ({ config, ...props }: RuleEngineSectionMenuProps) => {
    const counts = countsOf(config);
    return (
        <EditorSectionMenu
            items={ORDER.map(section => ({
                key: section,
                ...SECTION_META[section],
                icon: SECTION_ICONS[section],
                count: counts[section],
            }))}
            {...props}
        />
    );
};

export default RuleEngineSectionMenu;
