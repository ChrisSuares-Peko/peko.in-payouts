import { Col, Collapse, Row, Typography } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { FieldEditorValues } from '../../../types/postpaid/forms';
import { PREFILL_OPTIONS } from '../../../utils/postpaid/formBuilder';

type FieldAdvancedFieldsProps = {
    values: FieldEditorValues;
    definition: FormDefinition;
};

const FieldAdvancedFields = ({ values, definition }: FieldAdvancedFieldsProps) => {
    const groupOptions = [
        { value: '', label: 'No group' },
        ...definition.layout.reviewGroups.map(group => ({ value: group.key, label: group.label })),
    ];
    const fieldOptions = [
        { value: '', label: 'Always shown' },
        ...definition.fields
            .filter(field => field.key !== values.key)
            .map(field => ({ value: field.key, label: field.label })),
    ];

    return (
        <Collapse
            ghost
            size="small"
            items={[
                {
                    key: 'advanced',
                    label: (
                        <Typography.Text className="text-sm text-textBody">
                            Advanced: key{values.key ? ` ${values.key}` : ''}, help text, prefill,
                            review label, conditions
                        </Typography.Text>
                    ),
                    children: (
                        <Row gutter={[12, 0]}>
                            <Col xs={24} md={12}>
                                <TextInput
                                    name="key"
                                    type="text"
                                    label="Key"
                                    placeholder="Generated from the question"
                                    maxLength={50}
                                    allowAlphabetsAndNumbersOnly
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <TextInput
                                    name="help"
                                    type="text"
                                    label="Help text"
                                    placeholder="Shown as a tooltip"
                                    maxLength={300}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <TextInput
                                    name="placeholder"
                                    type="text"
                                    label="Placeholder"
                                    placeholder="Optional"
                                    maxLength={200}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <SelectInput
                                    name="prefillFrom"
                                    label="Prefill from the Peko profile"
                                    placeholder="No prefill"
                                    options={PREFILL_OPTIONS}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <TextInput
                                    name="pattern"
                                    type="text"
                                    label="Pattern (regular expression)"
                                    placeholder="^[1-9][0-9]{5}$"
                                    maxLength={200}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <TextInput
                                    name="patternMessage"
                                    type="text"
                                    label="Message when the pattern fails"
                                    placeholder="Enter a 6-digit PIN code"
                                    maxLength={200}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <TextInput
                                    name="reviewLabel"
                                    type="text"
                                    label="Label on the review step"
                                    placeholder="Defaults to the question"
                                    maxLength={200}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <SelectInput
                                    name="reviewGroup"
                                    label="Review group"
                                    placeholder="No group"
                                    options={groupOptions}
                                />
                            </Col>
                            <Col xs={24} md={12}>
                                <SelectInput
                                    name="showIfField"
                                    label="Show only when this question"
                                    placeholder="Always shown"
                                    options={fieldOptions}
                                />
                            </Col>
                            {values.showIfField && (
                                <Col xs={24} md={12}>
                                    <TextInput
                                        name="showIfEquals"
                                        type="text"
                                        label="equals this value"
                                        placeholder="yes"
                                        maxLength={100}
                                    />
                                </Col>
                            )}
                            {values.type === 'consent' && (
                                <>
                                    <Col xs={24} md={12}>
                                        <TextInput
                                            name="reviewValue"
                                            type="text"
                                            label="Value shown for a ticked consent"
                                            placeholder="For example: Allowed"
                                            maxLength={200}
                                        />
                                    </Col>
                                    <Col xs={24} md={12}>
                                        <TextInput
                                            name="linkText"
                                            type="text"
                                            label="Link text after the question"
                                            placeholder="Peko Postpaid terms"
                                            maxLength={100}
                                        />
                                    </Col>
                                    <Col xs={24} md={12}>
                                        <TextInput
                                            name="linkHrefFrom"
                                            type="text"
                                            label="Link target (config key)"
                                            placeholder="config.postpaidTermsUrl"
                                            maxLength={100}
                                        />
                                    </Col>
                                </>
                            )}
                        </Row>
                    ),
                },
            ]}
        />
    );
};

export default FieldAdvancedFields;
