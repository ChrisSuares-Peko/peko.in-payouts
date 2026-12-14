import React, { useMemo, useState } from 'react';

import { DownloadOutlined, EditOutlined, FileSearchOutlined, SearchOutlined } from '@ant-design/icons';
import { Avatar, Button, Col, Flex, Input, Pagination, Row, Segmented, Select, Table, Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { saveAs } from 'file-saver';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';
import { formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';
import { yearsData } from '@utils/yearData';

// import PreviousEmployerNotRecordedStrip from './PreviousEmployerNotRecordedStrip'; // warning hidden on the TDS page
import TDSDetailsModal from './TDSDetailsModal';
import { getSalaryDetailsByEmployeeId, updateTdsOverride } from '../../api/employeeSalaryApi/employeeSalary';
import { downloadPayslipByEmployee } from '../../api/employeeSalaryApi/SalaryProfileApi';
import useExportTds from '../../hooks/reports/useExportTDSApi';
import useGetTDSReportByEmployeeApi from '../../hooks/reports/useGetTDSReportByEmployeeApi';
import useGetTDSReportListApi from '../../hooks/reports/useGetTDSReportListApi';
import { usePreviousEmployerNotRecorded } from '../../hooks/reports/usePreviousEmployerNotRecorded';
import { filterState, SalaryProfileTdsDetails } from '../../types/salaryProfileTypes/employeeSalaryTable';
import { TDSReportItem, TDSReportSummary, TDSReportTdsEntry } from '../../types/types';
import useFilter from '../../utils/general/useFilter';
import { monthsArray } from '../../utils/salaryTable/data';
import { fyForMonth, salaryTdsSection, salaryTdsSectionShort } from '../../utils/tds/tdsSchedule';
import EditTdsModal from '../EmployeeSalary/EditTdsModal';
import TDSDetailsDrawer from '../EmployeeSalary/TDSDetailsDrawer';

const { Text } = Typography;

const MUTED = '#94A3B8';
const LABEL = '#6B7280';
const VALUE = '#101828';

// Whole rupees everywhere on this tab, same as the TDS drawer.
const fmt = (amount: number) => `₹${formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount || 0))}`;

// Matched against each row's taxRegime; '' = all regimes. The filter only narrows the
// table — the summary cards and the export always cover the whole month.
const regimeOptions = [
    { label: 'All', value: '' },
    { label: 'New', value: 'New Tax Regime' },
    { label: 'Old', value: 'Old Tax Regime' },
];

const monthName = (month: number | string) =>
    monthsArray.find(m => m.value === month.toString())?.label || '';

// "Oct 2026"
const shortPeriod = ({ month, year }: { month: number; year: number }) =>
    dayjs(new Date(year, month - 1, 1)).format('MMM YYYY');

// Old Tax Regime rows: where the TDS figure comes from — "Set by HR from Oct 2026" (it and
// later months), "Set by HR for Nov 2026" (that month only), or "Not entered".
const tdsEntryBadge = (entry: TDSReportTdsEntry) => {
    if (!entry.effectiveFrom) return 'Not entered';
    const period = shortPeriod(entry.effectiveFrom);
    return entry.applyToFutureMonths === false ? `Set by HR for ${period}` : `Set by HR from ${period}`;
};

const SummaryCard = ({
    label,
    value,
    note,
    background,
}: {
    label: string;
    value: React.ReactNode;
    note?: React.ReactNode;
    background: string;
}) => (
    <Flex vertical gap={6} className="p-4 md:p-[18px_22px]" style={{ background, borderRadius: 18, height: '100%' }}>
        <Text className="text-xs md:text-[13px]" style={{ color: LABEL }}>
            {label}
        </Text>
        <Text className="text-lg md:text-2xl font-bold" style={{ color: VALUE }}>
            {value}
        </Text>
        {note && (
            <Text className="text-xs" style={{ color: LABEL }}>
                {note}
            </Text>
        )}
    </Flex>
);

// Status of the month's TDS: recorded once every salary in the run is approved. Deposits
// to the government are not tracked here, so the card only ever says when one is due.
const statusCard = (summary: TDSReportSummary | null) => {
    if (!summary || summary.employeeCount === 0) {
        return { value: '—', note: 'No payroll run for this month' };
    }
    const due = `deposit due ${dayjs(summary.depositDueDate).format('D MMM YYYY')}`;
    if (summary.status === 'RECORDED') {
        return { value: 'Deducted', note: `Payroll recorded · ${due}` };
    }
    const notRecorded =
        summary.pendingCount === summary.employeeCount
            ? 'Payroll not yet recorded'
            : `${summary.pendingCount} of ${summary.employeeCount} salaries not yet approved`;
    return { value: 'Pending', note: `${notRecorded} · ${due}` };
};

const TDSTab = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    // Old Tax Regime row whose TDS is being entered.
    const [tdsEditRow, setTdsEditRow] = useState<TDSReportItem | null>(null);
    const [openTDSDetailsModal, setOpenTDSDetailsModal] = useState(false);

    const { tdsEmployeeDetails, detailsLoading, getTDSReportByEmployee } =
        useGetTDSReportByEmployeeApi();
    // The same step-by-step TDS breakdown the employee's Salary Profile shows (slabs, 87A
    // rebate / marginal relief, surcharge — each with its worked-calculation tooltip), so
    // both screens explain the tax identically. Falls back to the summary modal when that
    // month has no salary record to build it from.
    const [profileTdsDetails, setProfileTdsDetails] = useState<SalaryProfileTdsDetails | null>(null);
    const [profileTdsLoading, setProfileTdsLoading] = useState(false);
    const initialMonth = new Date().getMonth() + 1;
    const initialYear = new Date().getFullYear();

    const initialValues = {
        searchText: '',
        sort: 'ASC',
        page: 1,
        limit: 10,
        filter: '',
        year: initialYear,
        month: initialMonth,
    };
    const [filter, setFilter] = useState<filterState>(initialValues);
    const [regimeType, setRegimeType] = useState<string>('');
    const { handleSearch, handlePageChange, handleChangeMonth, handleChangeYear } = useFilter({
        setFilter,
    });
    const { tableDatas, summary, tableLoading, getTDSReportList } = useGetTDSReportListApi(
        filter.month,
        filter.year,
        ''
    );
    const { getTDSExcel } = useExportTds();
    // Employee whose TDS drawer is open.
    const [detailsEmployeeId, setDetailsEmployeeId] = useState<string | null>(null);
    // New Tax Regime joiners with no previous employer recorded — the yellow strip.
    // The strip is hidden on this page for now (see below); kept so it can be shown again.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { data: notRecorded, refresh: refreshNotRecorded } = usePreviousEmployerNotRecorded(
        Number(filter.month),
        Number(filter.year)
    );

    // Saves HR's TDS for the selected month (and later months when chosen) — the same entry
    // the Salary Profile edits — then reloads the register so the row shows it.
    const handleSaveTds = async (record: TDSReportItem, amount: number, applyToFutureMonths: boolean, note: string) => {
        const response = await updateTdsOverride({
            userId: id,
            userType: role,
            employeeId: record.employeeId,
            month: Number(filter.month),
            year: Number(filter.year),
            amount,
            applyToFutureMonths,
            note,
        });
        dispatch(
            showToast({
                description: response.success ? 'Income Tax (TDS) updated successfully' : response.errorMessage,
                variant: response.success ? 'success' : 'error',
            })
        );
        if (response.success) await getTDSReportList();
        return response.success;
    };

    const handleOpenDetails = async (selectedRowData: TDSReportItem) => {
        setOpenTDSDetailsModal(true);
        setDetailsEmployeeId(selectedRowData.employeeId);
        setProfileTdsDetails(null);
        setProfileTdsLoading(true);
        const [salaryDetails] = await Promise.all([
            getSalaryDetailsByEmployeeId({
                userId: id,
                userType: role,
                id: selectedRowData.employeeId,
                month: filter.month,
                year: filter.year,
            }),
            getTDSReportByEmployee(selectedRowData.employeeId, filter.month, filter.year),
        ]);
        setProfileTdsDetails(salaryDetails ? salaryDetails.tdsDetails || null : null);
        setProfileTdsLoading(false);
    };

    // After the drawer's "Previous employer this tax year" card saves: the month's TDS was
    // recalculated, so reload the open drawer (in place), the register and the strip.
    const handlePreviousEmployerChanged = async () => {
        if (!detailsEmployeeId) return;
        const [salaryDetails] = await Promise.all([
            getSalaryDetailsByEmployeeId({
                userId: id,
                userType: role,
                id: detailsEmployeeId,
                month: filter.month,
                year: filter.year,
            }),
            getTDSReportList(),
            refreshNotRecorded(),
        ]);
        if (salaryDetails) setProfileTdsDetails(salaryDetails.tdsDetails || null);
    };

    const filteredTableData = useMemo(() => {
        const search = filter.searchText.trim().toLowerCase();
        return tableDatas.filter(
            item =>
                (!regimeType || item.taxRegime === regimeType) &&
                (!search ||
                    [item.name, item.employeeCode, item.pan].some(value =>
                        (value || '').toLowerCase().includes(search)
                    ))
        );
    }, [filter.searchText, regimeType, tableDatas]);

    const startIndex = (filter.page - 1) * filter.limit;
    const paginatedTableData = filteredTableData.slice(startIndex, startIndex + filter.limit);
    const orderCount = filteredTableData.length;

    const handleDownloadPayslip = async (record: TDSReportItem) => {
        setDownloadingId(record.employeeId);
        const data = await downloadPayslipByEmployee({
            userId: id,
            userType: role,
            employeeId: record.employeeId,
            year: filter.year,
            month: filter.month,
        });
        if (data) {
            const uint8Array = new Uint8Array((data as any).pdfData.data);
            const blob = new Blob([uint8Array], { type: 'application/pdf' });
            saveAs(blob, `Payslip_${record.name}_${filter.month}_${filter.year}.pdf`);
        }
        setDownloadingId(null);
    };

    const handleExport = () => {
        getTDSExcel(`${filter.month}`, `${filter.year}`, '');
    };

    const handleRegimeChange = (value: string) => {
        setRegimeType(value);
        setFilter(prev => ({ ...prev, page: 1 }));
    };

    const getInitials = (name: string) =>
        (name || '').split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();

    const periodLabel = `${monthName(filter.month)} ${filter.year}`;
    const status = statusCard(summary);
    // Section 392 (earlier 192) from Tax Year 2026-27, Section 192 before.
    const periodFy = summary?.fy || fyForMonth(Number(filter.month), Number(filter.year));

    const tdsColumns: ColumnsType<TDSReportItem> = [
        {
            title: 'Employee',
            dataIndex: 'name',
            width: 240,
            fixed: 'left',
            render: (name: string, record) => (
                <Flex align="center" gap={10}>
                    <Avatar
                        src={record.profileImage}
                        style={{ backgroundColor: '#fde3cf', color: '#f56a00', flexShrink: 0 }}
                    >
                        {getInitials(name)}
                    </Avatar>
                    <Flex vertical>
                        <Text className="font-medium">{name}</Text>
                        {record.employeeCode && (
                            <Text className="text-xs" style={{ color: MUTED }}>
                                {record.employeeCode}
                            </Text>
                        )}
                    </Flex>
                </Flex>
            ),
        },
        {
            title: 'PAN',
            dataIndex: 'pan',
            width: 130,
            render: (pan: string | null) =>
                pan ? (
                    <Text>{pan}</Text>
                ) : (
                    <Tooltip title="No PAN on the employee's profile. Add it before filing Form 24Q — Section 206AA calls for a higher TDS rate when the PAN is missing.">
                        <Tag color="warning">Missing</Tag>
                    </Tooltip>
                ),
        },
        {
            title: 'Regime',
            dataIndex: 'taxRegime',
            width: 90,
            render: (regime: string) =>
                regime === 'Old Tax Regime' ? <Tag color="blue">Old</Tag> : <Tag color="green">New</Tag>,
        },
        {
            title: 'Gross',
            dataIndex: 'grossSalary',
            width: 130,
            align: 'right',
            render: (value: number) => fmt(value),
        },
        {
            title: 'Monthly CTC',
            dataIndex: 'monthlyCtc',
            width: 130,
            align: 'right',
            render: (value: number | null) => (value == null ? <Text style={{ color: MUTED }}>—</Text> : fmt(value)),
        },
        {
            title: (
                <Tooltip title="The year's projected taxable income (after the standard deduction and, in the Old regime, HRA, 80C and Professional Tax) divided by 12 — or, for an employee who joined this year with no previous employer recorded, by the months from joining to March.">
                    <span>Taxable Income (monthly)</span>
                </Tooltip>
            ),
            dataIndex: 'taxableIncomeMonthly',
            width: 170,
            align: 'right',
            render: (value: number) => fmt(value),
        },
        {
            title: 'Surcharge (annual)',
            dataIndex: 'surcharge',
            width: 150,
            align: 'right',
            render: (value: number) =>
                value > 0 ? fmt(value) : <Text style={{ color: MUTED }}>{fmt(0)}</Text>,
        },
        {
            title: 'TDS Deduction (monthly)',
            dataIndex: 'tdsDeduction',
            width: 190,
            align: 'right',
            render: (value: number, record) => {
                if (record.tdsEntry) {
                    return (
                        <Flex vertical align="end" gap={2}>
                            <Text className="font-medium">{fmt(value)}</Text>
                            {/* A closed month keeps its recorded figure — no "Not entered" there. */}
                            {(record.tdsEntry.editable || record.tdsEntry.effectiveFrom) && (
                                <Tag
                                    color={record.tdsEntry.effectiveFrom ? 'blue' : 'default'}
                                    style={{ marginInlineEnd: 0, fontSize: 11 }}
                                >
                                    {tdsEntryBadge(record.tdsEntry)}
                                </Tag>
                            )}
                        </Flex>
                    );
                }
                // "Incl. previous employer": the year's working counts a previous employer's
                // salary and TDS (Form 12B).
                const previousEmployerTag = record.includesPreviousEmployer ? (
                    <Tooltip title="The year's working includes the previous employer's salary and TDS (Form 12B).">
                        <Tag color="purple" style={{ marginInlineEnd: 0, fontSize: 11 }}>
                            Incl. previous employer
                        </Tag>
                    </Tooltip>
                ) : null;
                if (previousEmployerTag) {
                    return (
                        <Flex vertical align="end" gap={2}>
                            <Text className="font-medium">{fmt(value)}</Text>
                            {previousEmployerTag}
                        </Flex>
                    );
                }
                return value > 0 || record.totalTax > 0 ? (
                    <Text className="font-medium">{fmt(value)}</Text>
                ) : (
                    <Tooltip
                        title={`The year's tax is nil after the Section 87A rebate, so nothing is deducted under ${salaryTdsSection(periodFy)}.`}
                    >
                        <Flex vertical align="end" gap={2}>
                            <Text className="font-medium">{fmt(0)}</Text>
                            <Tag style={{ marginInlineEnd: 0, fontSize: 11 }}>Nil — {salaryTdsSectionShort(periodFy)}</Tag>
                        </Flex>
                    </Tooltip>
                );
            },
        },
        {
            title: (
                <Tooltip title={`TDS deducted from April up to and including ${periodLabel}.`}>
                    <span>TDS this year</span>
                </Tooltip>
            ),
            dataIndex: 'tdsThisYear',
            width: 140,
            align: 'right',
            render: (value: number | null) =>
                value ? fmt(value) : <Text style={{ color: MUTED }}>{fmt(0)}</Text>,
        },
        {
            title: 'Action',
            key: 'action',
            width: 110,
            align: 'center',
            render: (_: any, record: TDSReportItem) => (
                <Flex justify="center" gap={2}>
                    {/* Old Tax Regime: HR enters the TDS (no computed breakdown to show) — a
                        pencil while the month is open, nothing once approved or paid. */}
                    {record.tdsEntry ? (
                        record.tdsEntry.editable && (
                            <Tooltip title="Enter TDS">
                                <Button
                                    type="text"
                                    aria-label={`Enter TDS for ${record.name}`}
                                    icon={<EditOutlined style={{ color: '#ef4444', fontSize: 16 }} />}
                                    onClick={e => {
                                        e.stopPropagation();
                                        setTdsEditRow(record);
                                    }}
                                />
                            </Tooltip>
                        )
                    ) : (
                        <Tooltip title="TDS details">
                            <Button
                                type="text"
                                aria-label={`TDS details for ${record.name}`}
                                icon={<FileSearchOutlined style={{ color: '#ef4444', fontSize: 16 }} />}
                                onClick={e => {
                                    e.stopPropagation();
                                    handleOpenDetails(record);
                                }}
                            />
                        </Tooltip>
                    )}
                    {/* Payslips exist only once the month is marked paid. */}
                    {record.paymentStatus === 'PAID' && (
                        <Tooltip title="Download payslip">
                            <Button
                                type="text"
                                aria-label={`Download payslip for ${record.name}`}
                                icon={<DownloadOutlined style={{ color: '#ef4444', fontSize: 16 }} />}
                                loading={downloadingId === record.employeeId}
                                onClick={e => {
                                    e.stopPropagation();
                                    handleDownloadPayslip(record);
                                }}
                            />
                        </Tooltip>
                    )}
                </Flex>
            ),
        },
    ];

    return (
        <Row className="md:mt-6 xs:mt-4">
            <Col span={24}>
                <Row gutter={[8, 12]} align="middle" className="mb-5">
                    <Col xs={24} md={9}>
                        <Input
                            placeholder="Search by name, employee ID or PAN"
                            suffix={<SearchOutlined />}
                            allowClear
                            value={filter.searchText}
                            onChange={e => {
                                const value = e.target.value.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '');
                                handleSearch({ ...e, target: { ...e.target, value } });
                            }}
                        />
                    </Col>
                    <Col xs={24} md={6}>
                        <Segmented
                            block
                            options={regimeOptions}
                            value={regimeType}
                            onChange={value => handleRegimeChange(value as string)}
                            data-testid="tds-regime-filter"
                        />
                    </Col>
                    <Col xs={12} md={3}>
                        <Select
                            options={monthsArray}
                            className="w-full"
                            onChange={handleChangeMonth}
                            defaultValue={initialMonth.toString()}
                        />
                    </Col>
                    <Col xs={12} md={3}>
                        <Select
                            options={yearsData}
                            className="w-full"
                            onChange={handleChangeYear}
                            defaultValue={initialYear}
                        />
                    </Col>
                    <Col xs={24} md={3}>
                        <Button onClick={handleExport} className="w-full" icon={<DownloadOutlined />}>
                            Export
                        </Button>
                    </Col>
                </Row>

                <Flex justify="space-between" align="center" wrap="wrap" gap={8} className="mb-3">
                    <Text className="text-sm" style={{ color: '#535862' }}>
                        TDS register for <strong>{periodLabel}</strong>
                        {summary?.fy ? ` · FY ${summary.fy}` : ''}
                    </Text>
                    {filteredTableData.length !== tableDatas.length && (
                        <Text className="text-xs" style={{ color: MUTED }}>
                            Showing {filteredTableData.length} of {tableDatas.length} employees — totals and export
                            cover all of them.
                        </Text>
                    )}
                </Flex>

                <Row gutter={[12, 12]} className="mb-6">
                    <Col xs={24} sm={12} lg={6}>
                        <SummaryCard
                            label={`Employees · ${periodLabel}`}
                            value={summary?.employeeCount ?? 0}
                            background="#F3F6FF"
                        />
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                        <SummaryCard
                            label="Gross Salary (monthly)"
                            value={fmt(summary?.grossTotal ?? 0)}
                            background="#FFF6EA"
                        />
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                        <SummaryCard
                            label="TDS Deducted (monthly)"
                            value={fmt(summary?.tdsTotal ?? 0)}
                            background="#FFF2F2"
                        />
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                        <SummaryCard label="Status" value={status.value} note={status.note} background="#ECFDF3" />
                    </Col>
                </Row>

                {/* Hidden: the "previous employer not recorded" warning isn't shown on the TDS page. */}
                {/* <PreviousEmployerNotRecordedStrip data={notRecorded} place="tdsReport" className="mb-4" /> */}

                <Table
                    rowKey="employeeId"
                    scroll={{ x: 1200 }}
                    columns={tdsColumns}
                    dataSource={paginatedTableData}
                    loading={tableLoading}
                    pagination={false}
                    onRow={record =>
                        // Old Tax Regime rows have no computed breakdown — only the Action pencil.
                        record.tdsEntry
                            ? {}
                            : {
                                  onClick: e => {
                                      if (!(e.target as HTMLElement).closest('button')) {
                                          handleOpenDetails(record as TDSReportItem);
                                      }
                                  },
                                  className: 'cursor-pointer',
                              }
                    }
                />
                <Pagination
                    current={filter.page}
                    onChange={handlePageChange}
                    size="default"
                    className="text-end pt-6"
                    total={orderCount}
                    pageSize={filter.limit}
                />
                {profileTdsLoading || profileTdsDetails ? (
                    <TDSDetailsDrawer
                        open={openTDSDetailsModal}
                        onClose={() => setOpenTDSDetailsModal(false)}
                        details={profileTdsDetails}
                        loading={profileTdsLoading}
                        employeeId={detailsEmployeeId || undefined}
                        month={Number(filter.month)}
                        year={Number(filter.year)}
                        onPreviousEmployerChanged={handlePreviousEmployerChanged}
                    />
                ) : (
                    <TDSDetailsModal
                        open={openTDSDetailsModal}
                        handleCancel={() => setOpenTDSDetailsModal(false)}
                        selectedRow={tdsEmployeeDetails}
                        loading={detailsLoading}
                    />
                )}
                {tdsEditRow?.tdsEntry &&
                    (() => {
                        const entry = tdsEditRow.tdsEntry;
                        const month = Number(filter.month);
                        const year = Number(filter.year);
                        const entryIsThisMonth =
                            entry.effectiveFrom?.month === month && entry.effectiveFrom?.year === year;
                        return (
                            <EditTdsModal
                                open
                                month={month}
                                year={year}
                                currentAmount={tdsEditRow.tdsDeduction}
                                defaultApplyToFutureMonths={
                                    entryIsThisMonth ? entry.applyToFutureMonths !== false : false
                                }
                                defaultNote={entryIsThisMonth ? entry.note || '' : ''}
                                // e.g. "Set by HR from Oct 2026." — same wording as the row's badge.
                                currentEntryLabel={
                                    entry.effectiveFrom
                                        ? `${tdsEntryBadge(entry)}${entry.note ? `, ${entry.note}` : ''}.`
                                        : undefined
                                }
                                // "This month only" leaves later months on an earlier month's
                                // standing entry — not when this month's own entry is replaced.
                                standingFigure={
                                    entry.effectiveFrom && !entryIsThisMonth && entry.applyToFutureMonths !== false
                                        ? { amount: tdsEditRow.tdsDeduction, fromLabel: shortPeriod(entry.effectiveFrom) }
                                        : undefined
                                }
                                maxAmount={entry.maxAmount ?? undefined}
                                amountHint={
                                    entry.maxAmount != null
                                        ? `Up to ₹${formatNumberWithLocalStringWithoutDecimalPoint(entry.maxAmount)} this month, the pay left after other deductions. Whole rupees.`
                                        : 'Whole rupees.'
                                }
                                onCancel={() => setTdsEditRow(null)}
                                onSave={(amount, _month, _year, applyToFutureMonths, note) =>
                                    handleSaveTds(tdsEditRow, amount, applyToFutureMonths, note)
                                }
                            />
                        );
                    })()}
            </Col>
        </Row>
    );
};

export default TDSTab;
