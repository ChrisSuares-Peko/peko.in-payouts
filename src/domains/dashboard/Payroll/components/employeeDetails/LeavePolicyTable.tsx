import React, { useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Col, Flex, Input, Pagination, Row, Table } from 'antd';

import { useEmployeeLeaveApi } from '../../hooks/employeeProfileHooks/useEmployeeLeaveApi';
import { filterState } from '../../types/organizationSettings';
import useFilter from '../../utils/general/useFilter';
import { leaveColumns } from '../../utils/orgSettings/data';

type LeavePolicyTableProps = {
    employeeId: string;
};

// The leave policies that apply to this employee, read-only: leave types are set up for the
// whole company in Payroll settings › Leave Policies, so there's no Add / Edit / Delete here.
const LeavePolicyTable: React.FC<LeavePolicyTableProps> = ({ employeeId }) => {
    const initialValues = {
        searchText: '',
        page: 1,
        limit: 10,
    };

    const [filter, setFilter] = useState<filterState>(initialValues);
    const { handlePageChange, handleSearch } = useFilter({
        setFilter,
    });

    const { data, count, tableLoading } = useEmployeeLeaveApi(
        filter.page,
        filter.limit,
        filter.searchText,
        employeeId,
        false
    );

    const columns = (
        leaveColumns(
            () => {},
            () => {}
        ) ?? []
    ).filter(column => column.key !== 'action');

    return (
        <Row>
            <Col span={24}>
                <Flex justify="space-between">
                    <Col md={20} className="mb-6">
                        <Input
                            placeholder="Search by name"
                            suffix={<SearchOutlined />}
                            allowClear
                            value={filter.searchText}
                            onChange={e => {
                                const value = e.target.value.replace(
                                    /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu,
                                    ''
                                );
                                handleSearch({ ...e, target: { ...e.target, value } });
                            }}
                        />
                    </Col>
                </Flex>
                <Table
                    columns={columns}
                    dataSource={data || []}
                    loading={tableLoading}
                    pagination={false}
                />
                <Pagination
                    current={filter.page}
                    onChange={handlePageChange}
                    size="default"
                    className="text-end pt-7"
                    total={count}
                />
            </Col>
        </Row>
    );
};

export default LeavePolicyTable;
