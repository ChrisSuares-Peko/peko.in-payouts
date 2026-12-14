import { ShopOutlined } from '@ant-design/icons';
import { Flex } from 'antd';
import { useFormikContext } from 'formik';

import MultiSelectInput from '@components/atomic/inputs/MultiSelectInput';
import SwitchInput from '@components/atomic/inputs/SwitchInput';

import { RuleEngineFormValues } from '../../../types/postpaid/ruleEngines';
import { ELIGIBLE_SERVICE_OPTIONS } from '../../../utils/postpaid/settingsForm';
import SectionCard from '../common/SectionCard';

type EligibleServicesSectionProps = {
    isDisabled: boolean;
};

const EligibleServicesSection = ({ isDisabled }: EligibleServicesSectionProps) => {
    const { values } = useFormikContext<RuleEngineFormValues>();

    return (
        <SectionCard
            title="Eligible services"
            icon={<ShopOutlined />}
            subtitle="A service can use Postpaid only when it is allowed by the settings and by this engine. Inherit to apply the settings list as it is."
        >
            <Flex vertical gap={4}>
                <SwitchInput
                    name="inheritEligibleServices"
                    label="Inherit the settings list"
                    isDisabled={isDisabled}
                />
                {!values.inheritEligibleServices && (
                    <MultiSelectInput
                        name="eligibleServices"
                        label="Services this engine allows"
                        placeholder="Checkout access keys"
                        options={ELIGIBLE_SERVICE_OPTIONS}
                        isDisabled={isDisabled}
                        filterOption
                        showSelectAll
                    />
                )}
            </Flex>
        </SectionCard>
    );
};

export default EligibleServicesSection;
