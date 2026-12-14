import { Flex, Typography } from 'antd';
import { useFormikContext } from 'formik';

import { StatusTag } from '@components/molecular/statusTag';

import { PostpaidSettingsFormValues } from '../../../types/postpaid/settings';
import { displaySettingValue, settingsChanges } from '../../../utils/postpaid/settingsForm';

type ChangedTagProps = {
    name: keyof PostpaidSettingsFormValues;
};

const ChangedTag = ({ name }: ChangedTagProps) => {
    const { values, initialValues } = useFormikContext<PostpaidSettingsFormValues>();
    const changed = settingsChanges(values, initialValues).some(change => change.key === name);
    if (!changed) return null;
    return (
        <Flex align="center" gap={6}>
            <StatusTag tone="warning" dot={false} label="Changed" className="!h-5 !px-2" />
            <Typography.Text className="text-xs text-muted">
                Was {displaySettingValue(name, initialValues[name])}
            </Typography.Text>
        </Flex>
    );
};

export default ChangedTag;
