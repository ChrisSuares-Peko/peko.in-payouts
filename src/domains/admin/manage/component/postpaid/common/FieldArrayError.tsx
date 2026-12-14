import { Typography } from 'antd';
import { getIn, useFormikContext } from 'formik';

type FieldArrayErrorProps = {
    name: string;
};

const FieldArrayError = ({ name }: FieldArrayErrorProps) => {
    const { errors, submitCount } = useFormikContext();
    const error = getIn(errors, name);
    if (typeof error !== 'string' || submitCount === 0) return null;
    return <Typography.Text className="text-xs text-errorTextRed">{error}</Typography.Text>;
};

export default FieldArrayError;
