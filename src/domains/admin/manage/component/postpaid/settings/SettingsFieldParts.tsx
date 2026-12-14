import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';

import ChangedTag from './ChangedTag';
import { PostpaidSettingsFormValues } from '../../../types/postpaid/settings';
import { SETTINGS_FIELD_LABELS } from '../../../utils/postpaid/settingsForm';

const { Text } = Typography;

export const Label = ({ name }: { name: keyof PostpaidSettingsFormValues }) => (
    <Flex align="center" gap={8} wrap>
        {SETTINGS_FIELD_LABELS[name]}
        <ChangedTag name={name} />
    </Flex>
);

export const Help = ({ children }: { children: ReactNode }) => (
    <Text className="-mt-3 mb-4 block text-xs text-muted">{children}</Text>
);
