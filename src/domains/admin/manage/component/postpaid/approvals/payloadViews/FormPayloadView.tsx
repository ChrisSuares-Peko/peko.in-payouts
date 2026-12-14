import { Collapse, Descriptions, Flex, Input, Skeleton, Typography } from 'antd';

import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { PayloadViewProps } from './types';
import { useActiveFormDefinition } from '../../../../hooks/postpaid/useApprovalSources';
import { formDiff } from '../../../../utils/postpaid/approvalDiff';
import { summarizeDefinition } from '../../../../utils/postpaid/formBuilder';

const { Text } = Typography;

const FormPayloadView = ({ row }: PayloadViewProps) => {
    const payload = row.payload ?? {};
    const definition: FormDefinition | null =
        payload && Array.isArray(payload.fields) && payload.layout
            ? (payload as unknown as FormDefinition)
            : null;
    const version = typeof payload.version === 'number' ? payload.version : null;
    const source = useActiveFormDefinition(row.status === 'pending' && definition !== null);
    const changes =
        definition && !source.isLoading ? formDiff(source.definition, definition) : null;

    return (
        <Flex vertical gap={12}>
            <Descriptions bordered size="small" column={1} className="rounded-xl">
                <Descriptions.Item label="Form">{String(payload.name ?? '–')}</Descriptions.Item>
                <Descriptions.Item label="Publishes as">
                    v{version ?? '–'}
                    {version && version > 1 ? ` (replaces v${version - 1})` : ''}
                </Descriptions.Item>
                <Descriptions.Item label="Contents">
                    {definition ? summarizeDefinition(definition) : '–'}
                </Descriptions.Item>
            </Descriptions>
            {row.status === 'pending' && definition && (
                <Flex vertical gap={4}>
                    <Text className="text-sm font-medium text-textHeadings">
                        {changes
                            ? `${changes.count} change${changes.count === 1 ? '' : 's'} from the live version`
                            : 'Changes from the live version'}
                    </Text>
                    {source.isLoading && <Skeleton active title={false} paragraph={{ rows: 2 }} />}
                    {changes?.lines.map(line => (
                        <Text key={line} className="text-sm text-textBody">
                            {line}
                        </Text>
                    ))}
                </Flex>
            )}
            <Collapse
                className="rounded-xl"
                items={[
                    {
                        key: 'json',
                        label: <Text className="text-sm">Full definition as JSON</Text>,
                        children: (
                            <Input.TextArea
                                readOnly
                                autoSize={{ minRows: 6, maxRows: 24 }}
                                className="font-mono text-xs"
                                value={JSON.stringify(definition ?? {}, null, 2)}
                            />
                        ),
                    },
                ]}
            />
        </Flex>
    );
};

export default FormPayloadView;
