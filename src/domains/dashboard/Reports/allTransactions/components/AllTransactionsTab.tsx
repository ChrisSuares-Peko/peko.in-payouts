import React, { useCallback, useMemo } from 'react';

import type { TableProps } from 'antd';
import { Col, Pagination, Row, Table, Typography } from 'antd';

import { allTransactionColumns, SORT_FIELDS } from './allTransactionColumns';
import Headers from '../../components/Headers';
import useFilter from '../../hooks/useFilter';
import { filterOption } from '../../types/index';
import { ALL_TRANSACTIONS_PAGE_SIZE, SCOPE_OPTIONS } from '../constants';
import useAllTransactionDownload from '../hooks/useAllTransactionDownload';
import useAllTransactions from '../hooks/useAllTransactions';
import useAllTransactionsExport from '../hooks/useAllTransactionsExport';
import { AllTransactionEntry, AllTransactionExportFormat, AllTransactionFilters } from '../types';

interface Props {
    initialFrom: string;
    initialTo: string;
    categories: filterOption[];
}

type TableChange = NonNullable<TableProps<AllTransactionEntry>['onChange']>;

const AllTransactionsTab: React.FC<Props> = ({ initialFrom, initialTo, categories }) => {
    const initialFilters = useMemo<AllTransactionFilters>(
        () => ({
            from: initialFrom,
            to: initialTo,
            searchText: '',
            category: 'all',
            filter: '',
            sort: 'DESC',
            sortField: '',
            page: 1,
            itemsPerPage: ALL_TRANSACTIONS_PAGE_SIZE,
        }),
        [initialFrom, initialTo]
    );
    const { filters, setFilters, entries, total, loading } = useAllTransactions(initialFilters);
    const { exportAs } = useAllTransactionsExport(filters, total);
    const { downloading, download } = useAllTransactionDownload();
    const {
        handleSearch,
        handleChangeFilters,
        handleDateChange,
        handleFromChange,
        handleToChange,
        handlePageChange,
    } = useFilter({
        setFilter: setFilters,
        initalStartDate: initialFrom,
        initalEndDate: initialTo,
    });

    const options = useMemo(
        () => [...SCOPE_OPTIONS, ...categories.filter(option => option.value !== 'all')],
        [categories]
    );

    const handleTableChange = useCallback<TableChange>(
        (_pagination, tableFilters, sorter) => {
            const single = Array.isArray(sorter) ? sorter[0] : sorter;
            const sortField = single?.order ? SORT_FIELDS[String(single.columnKey)] || '' : '';
            const sort = single?.order === 'ascend' ? 'ASC' : 'DESC';
            const status = tableFilters.status?.length ? String(tableFilters.status[0]) : '';
            setFilters(prev =>
                prev.sortField === sortField && prev.sort === sort && prev.filter === status
                    ? prev
                    : { ...prev, sortField, sort, filter: status, page: 1 }
            );
        },
        [setFilters]
    );

    const columns = useMemo(
        () =>
            allTransactionColumns({
                statusFilter: filters.filter,
                downloading,
                onDownload: download,
            }),
        [filters.filter, downloading, download]
    );

    return (
        <Row gutter={[0, 8]}>
            <Col span={24}>
                <Row justify="space-between" align="middle">
                    <Col className="mb-2 mr-10">
                        <Typography.Title level={4} style={{ fontWeight: 400 }}>
                            All Transactions
                        </Typography.Title>
                    </Col>
                    <Col flex="auto">
                        <Headers
                            text="All Transactions"
                            category={options}
                            from={filters.from}
                            to={filters.to}
                            initialFrom={initialFrom}
                            initialTo={initialTo}
                            searchText={filters.searchText}
                            isLoading={loading}
                            orderLoading={false}
                            handleChangeFilters={handleChangeFilters}
                            handleDateChange={handleDateChange}
                            handleFromChange={handleFromChange}
                            handleToChange={handleToChange}
                            handleSearch={handleSearch}
                            handleDownloadReport={type =>
                                exportAs(type as AllTransactionExportFormat)
                            }
                        />
                    </Col>
                </Row>
            </Col>
            <Col span={24}>
                <Table
                    rowKey="id"
                    columns={columns}
                    dataSource={entries}
                    loading={loading}
                    scroll={{ x: 1460 }}
                    locale={{ emptyText: 'No transactions for these dates' }}
                    pagination={false}
                    onChange={handleTableChange}
                />
                <Pagination
                    current={filters.page}
                    pageSize={ALL_TRANSACTIONS_PAGE_SIZE}
                    onChange={handlePageChange}
                    size="default"
                    className="text-end pt-7"
                    style={{ display: 'block' }}
                    total={total}
                    showSizeChanger={false}
                />
            </Col>
        </Row>
    );
};

export default AllTransactionsTab;
