import { Collapse, Flex, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';

import { PayloadViewProps } from './types';
import {
    SettingDiffRow,
    settingsDiff,
    settingsUnchangedLine,
    settingsValuesOf,
} from '../../../../utils/postpaid/approvalDiff';

const { Text } = Typography;

const DiffRow = ({ row }: { row: SettingDiffRow }) => (
    <Flex align="start" gap={12} className="border-t border-borderDivider py-2.5 first:border-t-0">
        <Text className="w-[30%] text-sm text-textBody">{row.label}</Text>
        <Text className="w-[22%] text-sm text-muted">{row.now}</Text>
        <Flex vertical gap={2} className="min-w-0 flex-1">
            <Text className="text-sm font-medium text-textHeadings">{row.after}</Text>
            {row.note && <Text className="text-xs text-muted">{row.note}</Text>}
        </Flex>
        <StatusTag tone="warning" dot={false} label="Changed" />
    </Flex>
);

const SettingsPayloadView = ({ row, settings }: PayloadViewProps) => {
    const rows = settingsDiff(settings ?? null, settingsValuesOf(row.payload));
    const changed = rows.filter(item => item.changed);
    const unchanged = settingsUnchangedLine(rows);

    return (
        <Flex vertical gap={8}>
            <Flex gap={12} className="pb-1">
                <Text className="w-[30%] text-xs font-medium uppercase text-muted">Setting</Text>
                <Text className="w-[22%] text-xs font-medium uppercase text-muted">Now</Text>
                <Text className="flex-1 text-xs font-medium uppercase text-muted">
                    After approval
                </Text>
            </Flex>
            {changed.length ? (
                changed.map(item => <DiffRow key={item.key} row={item} />)
            ) : (
                <Text className="text-sm text-textBody">
                    Every value matches the saved settings.
                </Text>
            )}
            {unchanged && (
                <Collapse
                    ghost
                    size="small"
                    items={[
                        {
                            key: 'same',
                            label: <Text className="text-sm text-textBody">{unchanged}</Text>,
                            children: (
                                <Flex vertical gap={4}>
                                    {rows
                                        .filter(item => !item.changed)
                                        .map(item => (
                                            <Text key={item.key} className="text-sm text-textBody">
                                                {item.label}: {item.after}
                                            </Text>
                                        ))}
                                </Flex>
                            ),
                        },
                    ]}
                />
            )}
        </Flex>
    );
};

export default SettingsPayloadView;
