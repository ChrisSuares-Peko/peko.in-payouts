import { Col, Form, Row } from 'antd';

import InputTextArea from '@components/atomic/inputs/InputTextArea';
import SelectInput from '@components/atomic/inputs/SelectInput';

import { CREDIT_NOTE_REASON_OPTIONS } from '../../utils/constants/creditNote';

// Formik-bound atomic inputs (named `creditNote.*`) so validation errors show inline and the
// form's auto-focus can find and scroll to the Reason field when it is the first error.
const CreditNoteReasonSection = () => (
    <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
            Credit Note Details
        </span>
        <Form layout="vertical" className="w-full">
            <Row gutter={[12, 0]}>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="creditNote.reason"
                        label="Reason"
                        placeholder="Select reason"
                        options={CREDIT_NOTE_REASON_OPTIONS}
                        isRequired
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <InputTextArea
                        name="creditNote.reasonDetail"
                        label="Additional Detail"
                        placeholder="Describe the reason in more detail..."
                        maxLength={80}
                        autoSize={{ minRows: 1, maxRows: 3 }}
                    />
                </Col>
            </Row>
        </Form>
    </div>
);

export default CreditNoteReasonSection;
