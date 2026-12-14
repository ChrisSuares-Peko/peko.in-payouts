import { Form, Input } from 'antd';
import { useField } from 'formik';

const OtpCodeField = ({ name, autoFocus = false }: { name: string; autoFocus?: boolean }) => {
    const [field, meta, helpers] = useField<string>(name);
    const showError = Boolean(meta.touched && meta.error);

    return (
        <Form.Item
            className="!mb-0"
            validateStatus={showError ? 'error' : ''}
            help={showError ? meta.error : undefined}
        >
            <Input.OTP
                length={6}
                size="large"
                value={field.value}
                autoFocus={autoFocus}
                formatter={value => value.replace(/\D/g, '')}
                onInput={values => helpers.setValue(values.join(''))}
                onChange={value => helpers.setValue(value)}
            />
        </Form.Item>
    );
};

export default OtpCodeField;
