import { useMemo, useState } from 'react';

import { FormOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Pagination, Select, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';

import buildFormColumns from './formColumns';
import FormCreateModal from './FormCreateModal';
import { FORM_STATUS_OPTIONS, formDetailPath } from './statusMeta';
import useFormMutations from '../../../hooks/postpaid/useFormMutations';
import usePostpaidForms from '../../../hooks/postpaid/usePostpaidForms';
import { OnboardingFormStatus } from '../../../types/postpaid/forms';

const { Title, Text } = Typography;

const initialFilters = { status: '' as OnboardingFormStatus | '', page: 1, itemsPerPage: 10 };

const PostpaidForms = () => {
    const navigate = useNavigate();
    const [filters, setFilters] = useState(initialFilters);
    const [creating, setCreating] = useState(false);

    const { isLoading, tableData, count } = usePostpaidForms(filters);
    const { create, isCreating } = useFormMutations();

    const columns = useMemo(
        () => buildFormColumns({ onOpen: row => navigate(formDetailPath(row.id)) }),
        [navigate]
    );

    const handleCreate = async (values: { name: string; fromTemplate: boolean }) => {
        const created = await create(values.name.trim(), values.fromTemplate);
        if (!created) return;
        setCreating(false);
        navigate(formDetailPath(created.id));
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
                        <FormOutlined className="text-xl text-brandColor" />
                    </Flex>
                    <Flex vertical gap={2}>
                        <Title level={4} className="!mb-0">
                            Postpaid Forms
                        </Title>
                        <Text className="text-sm text-textBody">
                            The application corporates fill in to get a Postpaid limit: sections,
                            fields, required documents and review layout. Publish a draft through an
                            approval; exactly one form is active at a time.
                        </Text>
                    </Flex>
                </Flex>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
                    New form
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
                    <Select<OnboardingFormStatus | ''>
                        aria-label="Filter by status"
                        options={FORM_STATUS_OPTIONS}
                        value={filters.status}
                        onChange={value =>
                            setFilters(prev => ({ ...prev, status: value ?? '', page: 1 }))
                        }
                        className="w-full sm:w-[190px]"
                    />
                    {!isLoading && (
                        <Tag className="rounded-full border-0 bg-bgLightGray px-3 py-1 text-xs font-medium text-textGreyColor">
                            {count} {count === 1 ? 'form' : 'forms'}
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
                                    description="No onboarding forms yet. Create one from the designed template."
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

            <FormCreateModal
                open={creating}
                isCreating={isCreating}
                onCancel={() => setCreating(false)}
                onCreate={handleCreate}
            />
        </Flex>
    );
};

export default PostpaidForms;
