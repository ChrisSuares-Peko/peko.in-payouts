import { useMemo, useState } from 'react';

import { ExperimentOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Pagination, Select, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';

import buildRuleEngineColumns from './ruleEngineColumns';
import RuleEngineCreateModal from './RuleEngineCreateModal';
import { RULE_ENGINE_STATUS_OPTIONS, ruleEngineDetailPath } from './statusMeta';
import usePostpaidRuleEngines from '../../../hooks/postpaid/usePostpaidRuleEngines';
import useRuleEngineMutations from '../../../hooks/postpaid/useRuleEngineMutations';
import { RuleEngineStatus } from '../../../types/postpaid/ruleEngines';

const { Title, Text } = Typography;

const initialFilters = { status: '' as RuleEngineStatus | '', page: 1, itemsPerPage: 10 };

const PostpaidRuleEngines = () => {
    const navigate = useNavigate();
    const [filters, setFilters] = useState(initialFilters);
    const [creating, setCreating] = useState(false);

    const { isLoading, tableData, count } = usePostpaidRuleEngines(filters);
    const { create, isCreating } = useRuleEngineMutations();

    const columns = useMemo(
        () => buildRuleEngineColumns({ onOpen: row => navigate(ruleEngineDetailPath(row.id)) }),
        [navigate]
    );

    const handleCreate = async (values: {
        name: string;
        category: string;
        fromTemplate: boolean;
    }) => {
        const created = await create(
            values.name.trim(),
            values.category.trim(),
            values.fromTemplate
        );
        if (!created) return;
        setCreating(false);
        navigate(ruleEngineDetailPath(created.id));
    };

    return (
        <Flex vertical gap={20}>
            <Flex align="center" justify="space-between" gap={12} wrap>
                <Flex align="center" gap={12}>
                    <Flex
                        align="center"
                        justify="center"
                        className="size-10 rounded-xl bg-bgIconCard"
                    >
                        <ExperimentOutlined className="text-xl text-brandColor" />
                    </Flex>
                    <Flex vertical gap={2}>
                        <Title level={4} className="!mb-0">
                            Postpaid Rule Engines
                        </Title>
                        <Text className="text-sm text-textBody">
                            Scorecards linked to the application form, tiers, rules and guardrails
                            that turn the corporate&apos;s answers into a credit limit.
                        </Text>
                    </Flex>
                </Flex>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
                    New engine
                </Button>
            </Flex>

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Flex
                    gap={12}
                    wrap
                    align="center"
                    justify="space-between"
                    className="border-b border-borderDivider pb-4"
                >
                    <Select<RuleEngineStatus | ''>
                        aria-label="Filter by status"
                        options={RULE_ENGINE_STATUS_OPTIONS}
                        value={filters.status}
                        onChange={value =>
                            setFilters(prev => ({ ...prev, status: value ?? '', page: 1 }))
                        }
                        className="w-full sm:w-[190px]"
                    />
                    {!isLoading && (
                        <Tag className="rounded-full border-0 bg-bgLightGray px-3 py-1 text-xs font-medium text-textGreyColor">
                            {count} {count === 1 ? 'engine' : 'engines'}
                        </Tag>
                    )}
                </Flex>

                <Flex vertical className="pt-4">
                    <GenericTable
                        columns={columns}
                        dataSource={tableData}
                        loading={isLoading}
                        rowKey="id"
                        locale={{
                            emptyText: (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="No rule engines yet. Create one from the default template."
                                />
                            ),
                        }}
                    />
                    {count > 0 && (
                        <Flex justify="end" className="pt-4">
                            <Pagination
                                current={filters.page}
                                pageSize={filters.itemsPerPage}
                                total={count}
                                showSizeChanger={false}
                                hideOnSinglePage
                                onChange={page => setFilters(prev => ({ ...prev, page }))}
                            />
                        </Flex>
                    )}
                </Flex>
            </Flex>

            <RuleEngineCreateModal
                open={creating}
                isCreating={isCreating}
                onCancel={() => setCreating(false)}
                onCreate={handleCreate}
            />
        </Flex>
    );
};

export default PostpaidRuleEngines;
