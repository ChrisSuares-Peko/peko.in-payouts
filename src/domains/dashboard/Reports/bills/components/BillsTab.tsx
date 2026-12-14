import React, { useMemo } from 'react';

import { Col, Pagination, Row, Table, Typography } from 'antd';

import { billColumns } from './billColumns';
import Headers from '../../components/Headers';
import useFilter from '../../hooks/useFilter';
import useBillDownload from '../hooks/useBillDownload';
import useBills from '../hooks/useBills';
import useBillsExport from '../hooks/useBillsExport';
import { BillExportFormat } from '../types';

const PAGE_SIZE = 10;

const noop = () => undefined;

interface Props {
    initialFrom: string;
    initialTo: string;
}

const BillsTab: React.FC<Props> = ({ initialFrom, initialTo }) => {
    const initialFilters = useMemo(
        () => ({
            from: initialFrom,
            to: initialTo,
            searchText: '',
            page: 1,
            itemsPerPage: PAGE_SIZE,
        }),
        [initialFrom, initialTo]
    );
    const { filters, setFilters, entries, total, loading } = useBills(initialFilters);
    const { downloadingId, download } = useBillDownload();
    const { exportAs } = useBillsExport(filters, total);
    const { handleSearch, handleDateChange, handleFromChange, handleToChange, handlePageChange } =
        useFilter({
            setFilter: setFilters,
            initalStartDate: initialFrom,
            initalEndDate: initialTo,
        });

    const columns = useMemo(() => billColumns(downloadingId, download), [downloadingId, download]);

    return (
        <Row gutter={[0, 8]}>
            <Col span={24}>
                <Row justify="space-between" align="middle">
                    <Col className="mb-2 mr-10">
                        <Typography.Title level={4} style={{ fontWeight: 400 }}>
                            Bills
                        </Typography.Title>
                    </Col>
                    <Col flex="auto">
                        <Headers
                            text="Bills"
                            category={[]}
                            showCategory={false}
                            from={filters.from}
                            to={filters.to}
                            initialFrom={initialFrom}
                            initialTo={initialTo}
                            searchText={filters.searchText}
                            isLoading={loading}
                            orderLoading={false}
                            handleChangeFilters={noop}
                            handleDateChange={handleDateChange}
                            handleFromChange={handleFromChange}
                            handleToChange={handleToChange}
                            handleSearch={handleSearch}
                            handleDownloadReport={type => exportAs(type as BillExportFormat)}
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
                    scroll={{ x: 1340 }}
                    locale={{ emptyText: 'No bills for these dates' }}
                    pagination={false}
                />
                <Pagination
                    current={filters.page}
                    pageSize={PAGE_SIZE}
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

export default BillsTab;
