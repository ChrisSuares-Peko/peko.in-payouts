import { SafetyOutlined } from '@ant-design/icons';
import { Col, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { fieldOptionLabel } from './FieldPicker';
import { LinkableField } from '../../../types/postpaid/ruleEngines';
import { NUMERIC_FIELD_TYPES } from '../../../utils/postpaid/ruleEngineForm';
import SectionCard from '../common/SectionCard';

type GuardrailsSectionProps = {
    fields: LinkableField[];
    isDisabled: boolean;
};

const GuardrailsSection = ({ fields, isDisabled }: GuardrailsSectionProps) => {
    const volumeOptions = fields
        .filter(field => NUMERIC_FIELD_TYPES.includes(field.type))
        .map(field => ({ value: field.key, label: fieldOptionLabel(field) }));

    return (
        <SectionCard
            title="Guardrails"
            icon={<SafetyOutlined />}
            subtitle="Applied after the rules: the limit is capped by the maximum and by a share of the monthly volume the corporate entered, then lifted to the minimum."
        >
            <Row gutter={[16, 0]}>
                <Col xs={24} md={8}>
                    <TextInput
                        name="guardrails.minLimit"
                        type="text"
                        label="Minimum limit"
                        placeholder="5000"
                        prefix="₹"
                        isRequired
                        isDisabled={isDisabled}
                        allowDecimalsOnly
                    />
                </Col>
                <Col xs={24} md={8}>
                    <TextInput
                        name="guardrails.maxLimit"
                        type="text"
                        label="Maximum limit"
                        placeholder="500000"
                        prefix="₹"
                        isRequired
                        isDisabled={isDisabled}
                        allowDecimalsOnly
                    />
                </Col>
                <Col xs={24} md={8}>
                    <TextInput
                        name="guardrails.maxPctOfMonthlyVolume"
                        type="text"
                        label="Cap as % of monthly volume"
                        placeholder="150"
                        suffix="%"
                        isRequired
                        isDisabled={isDisabled}
                        allowDecimalsOnly
                    />
                </Col>
                <Col xs={24} md={16}>
                    <SelectInput
                        name="guardrails.volumeFieldKey"
                        label="Monthly volume comes from"
                        placeholder="No volume cap"
                        options={volumeOptions}
                        isDisabled={isDisabled}
                        allowClear
                        showSearch
                        optionFilterProp="children"
                        showToolTip
                        tooltipText="An amount or number field of the form. Leave it empty to skip the volume cap."
                    />
                </Col>
            </Row>
        </SectionCard>
    );
};

export default GuardrailsSection;
