import { Form, Input, Typography } from 'antd';

import TextAreaInput from '@components/atomic/inputs/TextAreaInput';

import { STARTUP_INDIA_COUNTRY } from '../../utils/startupIndiaForm';

const { Text } = Typography;

// Doc §6.3. Drafted on Form 1's Continue when empty; always editable.
const StartupIndiaForm2Step = ({ isDrafted }: { isDrafted: boolean }) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        {isDrafted && (
            <Text className="block !mb-4 !text-[13px] !text-[#64748b]">
                Drafted from your Form 1 details. Review and edit before continuing.
            </Text>
        )}
        <TextAreaInput name="whoWeAre" label="Who We Are" placeholder="Company identity and team" isRequired minRows={3} />
        <TextAreaInput
            name="problemStatement"
            label="Problem Statement"
            placeholder="The real-world problem the startup addresses"
            isRequired
            minRows={3}
        />
        <TextAreaInput name="solution" label="Solution" placeholder="How the company solves that problem" isRequired minRows={3} />
        <TextAreaInput name="uniqueness" label="Uniqueness" placeholder="What makes this startup unique" isRequired minRows={3} />
        <Form.Item label="Country" required>
            <Input value={STARTUP_INDIA_COUNTRY} disabled className="h-10" />
        </Form.Item>
        <TextAreaInput
            name="revenueGrowth"
            label="Revenue / Growth"
            placeholder="Revenue model and growth strategy"
            isRequired
            minRows={3}
        />
    </Form>
);

export default StartupIndiaForm2Step;
