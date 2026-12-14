import { CloudUploadOutlined } from '@ant-design/icons';
import { Col, Row } from 'antd';

import MultiTextInput from '@components/atomic/inputs/MultiTextInput';
import TextInput from '@components/atomic/inputs/TextInput';

import SectionCard from '../common/SectionCard';

type UploadRulesEditorProps = {
    isDisabled: boolean;
};

const UploadRulesEditor = ({ isDisabled }: UploadRulesEditorProps) => (
    <SectionCard
        title="Upload rules"
        icon={<CloudUploadOutlined />}
        subtitle="Applied to every document slot in the browser and on the server."
    >
        <Row gutter={[16, 0]}>
            <Col xs={24} md={16}>
                <MultiTextInput
                    name="layout.uploadRules.accept"
                    type="text"
                    label="Allowed file types"
                    placeholder="Type an extension such as .pdf and press Enter"
                    isDisabled={isDisabled}
                    maxItems={10}
                />
            </Col>
            <Col xs={24} md={8}>
                <TextInput
                    name="layout.uploadRules.maxSizeMb"
                    type="text"
                    label="Maximum size per file (MB)"
                    placeholder="20"
                    isDisabled={isDisabled}
                    allowNumbersOnly
                    maxLength={2}
                />
            </Col>
        </Row>
    </SectionCard>
);

export default UploadRulesEditor;
