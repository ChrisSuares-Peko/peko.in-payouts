import { Col, Collapse, Flex, Row, Typography } from 'antd';

import FieldLabelValue from '@components/molecular/Text/FieldLabelValue';

import KybSection from './KybSection';
import { PaymentLinksKybDetailSection } from '../../types/paymentLinksKyb';

interface KybDetailsSectionProps {
    sections: PaymentLinksKybDetailSection[];
}

const isFilledIn = (section: PaymentLinksKybDetailSection) =>
    section.groups.some(group => group.items.some(item => item.value !== null));

const KybDetailsSection = ({ sections }: KybDetailsSectionProps) => (
    <KybSection
        title="Onboarding form"
        helper="What the corporate entered in each step. Check it against the documents before you send the application on."
    >
        <Collapse
            size="small"
            items={sections.map(section => {
                const filledIn = isFilledIn(section);
                return {
                    key: section.key,
                    label: section.title,
                    extra: filledIn ? null : (
                        <Typography.Text className="text-xs text-textGreyLight">
                            Not filled in
                        </Typography.Text>
                    ),
                    children: filledIn ? (
                        <Flex vertical gap={12}>
                            {section.groups.map(group => (
                                <Flex vertical gap={8} key={group.title ?? section.key}>
                                    {group.title && (
                                        <Typography.Text className="text-xs font-semibold text-textGreyLight">
                                            {group.title}
                                        </Typography.Text>
                                    )}
                                    <Row gutter={[16, 4]}>
                                        {group.items.map(item => (
                                            <Col key={item.label} xs={24} sm={12}>
                                                <FieldLabelValue
                                                    label={item.label}
                                                    value={item.value}
                                                />
                                            </Col>
                                        ))}
                                    </Row>
                                </Flex>
                            ))}
                        </Flex>
                    ) : (
                        <Typography.Text className="text-sm text-textGreyLight">
                            The corporate has not filled in this step yet.
                        </Typography.Text>
                    ),
                };
            })}
        />
    </KybSection>
);

export default KybDetailsSection;
