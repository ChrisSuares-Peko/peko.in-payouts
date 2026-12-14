import React, { useMemo, useState } from 'react';

import {
    Alert,
    Button,
    Card,
    Checkbox,
    Col,
    DatePicker,
    Flex,
    Input,
    InputNumber,
    Radio,
    Row,
    Select,
    Table,
    TableColumnsType,
    Tooltip,
    Typography,
} from 'antd';
import { Dayjs } from 'dayjs';

import { RevisionCandidate, RevisionCandidatesResponse } from '../../api/reviseCtc';
import {
    AMOUNT_MAX,
    formatRevisionDate,
    isAllowedNumericText,
    NumericTextRules,
    PERCENT_MAX,
    PERCENT_MIN,
    pluralize,
    REVISE_CTC_REASON_OPTIONS,
    RevisionRule,
} from '../../utils/reviseCtc/reviseCtc';

const { Text } = Typography;

export type ScopeType = 'ALL' | 'DEPARTMENT' | 'DESIGNATION' | 'SELECTED';

export interface ChooseRow extends RevisionCandidate {
    ticked: boolean;
    revisedOnOrAfter: boolean;
    newCtc: number | null;
}

interface ChooseStepProps {
    candidates: RevisionCandidatesResponse;
    rows: ChooseRow[]; // the rows in scope, with tick state and resolved New CTC
    isPreset: boolean;
    scope: ScopeType;
    onScopeChange: (scope: ScopeType) => void;
    departmentId: string | null;
    onDepartmentChange: (id: string | null) => void;
    designation: string | null;
    onDesignationChange: (designation: string | null) => void;
    selectedIds: string[];
    onSelectedIdsChange: (ids: string[]) => void;
    rule: RevisionRule;
    onRuleChange: (rule: RevisionRule) => void;
    effectiveDate: Dayjs | null;
    onEffectiveDateChange: (date: Dayjs | null) => void;
    reason: string;
    onReasonChange: (reason: string) => void;
    customReason: string;
    onCustomReasonChange: (reason: string) => void;
    // Shown inline under Reason (or its description, for "Other") after Preview is clicked
    // without one. The reason doesn't disable Preview — it is checked on click instead.
    reasonError?: string | null;
    onToggle: (employeeId: string, ticked: boolean) => void;
    onToggleAll: (employeeIds: string[], ticked: boolean) => void;
    onCtcChange: (employeeId: string, value: number | null) => void;
    canPreview: boolean;
    // Why the Preview button is disabled, shown on hover.
    previewHint?: string;
    previewing: boolean;
    onPreview: () => void;
}

const MUTED = '#94A3B8';
const SETTINGS_CARD_STYLE: React.CSSProperties = { height: '100%', background: '#FAFAFB', borderColor: '#E9EAEB' };
const SETTINGS_CARD_STYLES = { header: { background: '#F3F4F6' } };
const PAGE_SIZES = ['10', '20', '30', '50'];

// "₹ 73,375" — the table's amount format.
const formatAmount = (amount: number) => `₹ ${Math.round(amount).toLocaleString('en-IN')}`;
const rupeeFormatter = (value: number | string | undefined) => {
    if (value === undefined || value === '') return '';
    const n = Number(value);
    // Half-typed text such as "-" isn't a number yet; show it as typed.
    return Number.isNaN(n) ? String(value) : n.toLocaleString('en-IN');
};

const CTC_RULES: NumericTextRules = { decimals: 0, allowNegative: false, max: AMOUNT_MAX };
const PERCENT_RULES: NumericTextRules = { decimals: 2, allowNegative: true, min: PERCENT_MIN, max: PERCENT_MAX };
const FIXED_RULES: NumericTextRules = { decimals: 0, allowNegative: true, min: -AMOUNT_MAX, max: AMOUNT_MAX };

// Stops a key or paste that would leave the field holding anything but an allowed number
// (letters, symbols, a second "-" or ".", or a value past the limits) before it lands.
const numericGuard = (rules: NumericTextRules) => {
    const nextText = (input: HTMLInputElement, insert: string) => {
        const { value, selectionStart, selectionEnd } = input;
        return value.slice(0, selectionStart ?? value.length) + insert + value.slice(selectionEnd ?? value.length);
    };
    return {
        onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
            // Leave shortcuts and keys like Backspace, Tab and the arrows alone.
            if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
            if (!isAllowedNumericText(nextText(e.currentTarget, e.key), rules)) e.preventDefault();
        },
        onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => {
            const pasted = e.clipboardData.getData('text').trim();
            if (!isAllowedNumericText(nextText(e.currentTarget, pasted), rules)) e.preventDefault();
        },
    };
};
const ctcGuard = numericGuard(CTC_RULES);
const percentGuard = numericGuard(PERCENT_RULES);
const fixedGuard = numericGuard(FIXED_RULES);

const employeeMatches = (row: RevisionCandidate, text: string) => {
    const q = text.trim().toLowerCase();
    if (!q) return true;
    return [row.name, row.employeeCode, row.departmentName].some(v => (v || '').toLowerCase().includes(q));
};

const isSelectable = (row: RevisionCandidate) => row.currentAnnualCTC != null && !row.error;

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
    <Text className="text-xs font-medium">{children}</Text>
);

const ChooseStep = ({
    candidates,
    rows,
    isPreset,
    scope,
    onScopeChange,
    departmentId,
    onDepartmentChange,
    designation,
    onDesignationChange,
    selectedIds,
    onSelectedIdsChange,
    rule,
    onRuleChange,
    effectiveDate,
    onEffectiveDateChange,
    reason,
    onReasonChange,
    customReason,
    onCustomReasonChange,
    reasonError = null,
    onToggle,
    onToggleAll,
    onCtcChange,
    canPreview,
    previewHint,
    previewing,
    onPreview,
}: ChooseStepProps) => {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    // The New CTC box being typed in keeps its own text — plain digits, no grouping — until
    // it loses focus. Otherwise clearing it brought the rule's figure straight back while the
    // cursor was still in it, and re-grouping on every key moved the cursor, so the next digits
    // merged with that figure (₹7,50,07,56,000). Left empty, the box goes back to the rule's
    // figure on blur; anything typed (0 included) is kept as typed.
    const [editingCtc, setEditingCtc] = useState<{ employeeId: string; text: string } | null>(null);

    const tickedCount = rows.filter(r => r.ticked).length;
    const filteredRows = useMemo(() => rows.filter(r => employeeMatches(r, search)), [rows, search]);
    // The header checkbox acts on every tickable employee in the list across all pages — or,
    // with a search active, only on those matching it. All ticked → ticked (click unticks
    // them); none → empty; some, on any page → a dash. Clicking empty or a dash ticks them all.
    const headerRows = filteredRows.filter(isSelectable);
    const allHeaderTicked = headerRows.length > 0 && headerRows.every(r => r.ticked);
    const someHeaderTicked = headerRows.some(r => r.ticked);

    const employeeOptions = useMemo(
        () =>
            candidates.employees.map(e => ({
                value: e.employeeId,
                label: e.employeeCode ? `${e.name} (${e.employeeCode})` : e.name,
            })),
        [candidates.employees]
    );

    const columns: TableColumnsType<ChooseRow> = [
        {
            key: 'employee',
            title: 'Employee',
            render: (_, row) => (
                <Flex vertical>
                    <Text className="text-sm">{row.name}</Text>
                    <Text className="text-xs" style={{ color: MUTED }}>
                        {[row.employeeCode, row.departmentName].filter(Boolean).join(', ') || '—'}
                    </Text>
                    {row.revisedOnOrAfter && row.latestRevision && (
                        <Text className="text-xs" style={{ color: '#B45309' }}>
                            Revised from {formatRevisionDate(row.latestRevision.effectiveFrom)}
                        </Text>
                    )}
                    {row.error && (
                        <Text className="text-xs" style={{ color: '#DC2626' }}>
                            {row.error}
                        </Text>
                    )}
                </Flex>
            ),
        },
        {
            key: 'basic',
            title: 'Basic / month',
            align: 'right',
            width: 150,
            render: (_, row) => (row.basicMonthly != null ? formatAmount(row.basicMonthly) : '—'),
        },
        {
            key: 'current',
            title: 'Current CTC',
            align: 'right',
            width: 170,
            render: (_, row) => (row.currentAnnualCTC != null ? formatAmount(row.currentAnnualCTC) : '—'),
        },
        {
            key: 'new',
            title: 'New CTC',
            align: 'right',
            width: 190,
            render: (_, row) => {
                const isEditing = editingCtc?.employeeId === row.employeeId;
                const grouped = row.newCtc != null ? Math.round(row.newCtc).toLocaleString('en-IN') : '';
                const shown = isEditing ? editingCtc.text : grouped;
                const isZero = !isEditing && row.newCtc === 0;
                return (
                    <Flex vertical align="flex-end" style={{ width: 160, marginLeft: 'auto' }}>
                        <Input
                            aria-label={`New CTC for ${row.name}`}
                            className="w-full"
                            prefix="₹"
                            inputMode="numeric"
                            {...ctcGuard}
                            disabled={!isSelectable(row)}
                            status={isZero ? 'error' : undefined}
                            value={shown}
                            onFocus={() =>
                                setEditingCtc({
                                    employeeId: row.employeeId,
                                    text: row.newCtc != null ? String(Math.round(row.newCtc)) : '',
                                })
                            }
                            onChange={e => {
                                // ctcGuard already stops anything but digits; commas never appear while typing.
                                const text = e.target.value.replace(/,/g, '');
                                setEditingCtc({ employeeId: row.employeeId, text });
                                if (text !== '') onCtcChange(row.employeeId, Number(text));
                            }}
                            onBlur={() => {
                                if (isEditing && editingCtc.text === '') onCtcChange(row.employeeId, null);
                                setEditingCtc(null);
                            }}
                        />
                        {isZero && (
                            <Text className="text-xs" style={{ color: '#DC2626' }}>
                                Enter a CTC above ₹0
                            </Text>
                        )}
                    </Flex>
                );
            },
        },
        // Spacer column, as in the design.
        { key: 'spacer', width: 190, render: () => null },
    ];

    return (
        <Flex vertical gap={16}>
            <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                    <Card
                        size="small"
                        title="Who do you want to revise CTC for?"
                        style={SETTINGS_CARD_STYLE}
                        styles={SETTINGS_CARD_STYLES}
                    >
                        <Flex vertical gap={10}>
                            <Radio.Group value={scope} onChange={e => onScopeChange(e.target.value)}>
                                <Radio value="ALL">
                                    {isPreset ? 'Everyone affected by the PF ceiling change' : 'All active employees'}
                                </Radio>
                                <Radio value="DEPARTMENT">A department</Radio>
                                <Radio value="DESIGNATION">A designation</Radio>
                                <Radio value="SELECTED">Select employees</Radio>
                            </Radio.Group>

                            {scope === 'DEPARTMENT' && (
                                <Select
                                    style={{ maxWidth: 320 }}
                                    placeholder="Choose a department"
                                    showSearch
                                    optionFilterProp="label"
                                    options={candidates.departments.map(d => ({ value: d.id, label: d.name }))}
                                    value={departmentId ?? undefined}
                                    onChange={value => onDepartmentChange(value ?? null)}
                                />
                            )}
                            {scope === 'DESIGNATION' && (
                                <Select
                                    style={{ maxWidth: 320 }}
                                    placeholder="Choose a designation"
                                    showSearch
                                    optionFilterProp="label"
                                    options={candidates.designations.map(d => ({ value: d, label: d }))}
                                    value={designation ?? undefined}
                                    onChange={value => onDesignationChange(value ?? null)}
                                />
                            )}
                            {scope === 'SELECTED' && (
                                <Flex vertical gap={4}>
                                    <Select
                                        mode="multiple"
                                        placeholder="Search by name or ID"
                                        showSearch
                                        optionFilterProp="label"
                                        options={employeeOptions}
                                        value={selectedIds}
                                        onChange={onSelectedIdsChange}
                                        maxTagCount="responsive"
                                    />
                                    <Flex gap={12} align="center">
                                        <Text className="text-xs" style={{ color: MUTED }}>
                                            {pluralize(selectedIds.length, 'employee')} chosen
                                        </Text>
                                        {selectedIds.length > 0 && (
                                            <Button
                                                type="link"
                                                size="small"
                                                className="p-0 text-xs"
                                                onClick={() => onSelectedIdsChange([])}
                                            >
                                                Clear all
                                            </Button>
                                        )}
                                    </Flex>
                                </Flex>
                            )}

                            <Text className="text-xs" style={{ color: MUTED }}>
                                {tickedCount === 0
                                    ? 'No employees selected yet. Tick the ones to revise in the list below.'
                                    : `${pluralize(tickedCount, 'employee')} selected. Untick anyone to leave out in the list below.`}
                            </Text>
                        </Flex>
                    </Card>
                </Col>

                <Col xs={24} lg={12}>
                    <Card
                        size="small"
                        title="How much do you want to revise the CTC by?"
                        style={SETTINGS_CARD_STYLE}
                        styles={SETTINGS_CARD_STYLES}
                    >
                        <Flex vertical gap={10}>
                            <Radio.Group
                                value={rule.type}
                                onChange={e => onRuleChange({ type: e.target.value, value: null })}
                            >
                                {isPreset && <Radio value="PF_CEILING">The employer&apos;s extra PF (ceiling change)</Radio>}
                                <Radio value="PERCENT">A percentage of the current CTC</Radio>
                                <Radio value="FIXED">A fixed amount a year</Radio>
                            </Radio.Group>

                            {/* Top-aligned: an inline error under Reason must hang below its field,
                                not lift the label and dropdown out of line with the others. */}
                            <Flex wrap="wrap" align="flex-start" gap={12}>
                                {rule.type !== 'PF_CEILING' && (
                                    <Flex vertical gap={4}>
                                        <FieldLabel>Increase</FieldLabel>
                                        {rule.type === 'PERCENT' ? (
                                            <InputNumber
                                                aria-label="Increase percentage"
                                                style={{ width: 120 }}
                                                addonAfter="%"
                                                controls={false}
                                                min={PERCENT_MIN}
                                                max={PERCENT_MAX}
                                                precision={2}
                                                {...percentGuard}
                                                value={rule.value ?? undefined}
                                                onChange={value =>
                                                    onRuleChange({ type: 'PERCENT', value: value == null ? null : Number(value) })
                                                }
                                            />
                                        ) : (
                                            <InputNumber
                                                aria-label="Increase a year"
                                                style={{ width: 160 }}
                                                prefix="₹"
                                                precision={0}
                                                min={-AMOUNT_MAX}
                                                max={AMOUNT_MAX}
                                                {...fixedGuard}
                                                controls={false}
                                                value={rule.value ?? undefined}
                                                formatter={rupeeFormatter}
                                                parser={value => (value || '').replace(/[^0-9-]/g, '')}
                                                onChange={value =>
                                                    onRuleChange({ type: 'FIXED', value: value == null ? null : Number(value) })
                                                }
                                            />
                                        )}
                                    </Flex>
                                )}
                                <Flex vertical gap={4}>
                                    <FieldLabel>Effective date</FieldLabel>
                                    <DatePicker
                                        format="D MMM YYYY"
                                        placeholder="Select date"
                                        value={effectiveDate}
                                        onChange={onEffectiveDateChange}
                                    />
                                </Flex>
                                <Flex vertical gap={4}>
                                    <FieldLabel>Reason</FieldLabel>
                                    <Select
                                        style={{ width: 240 }}
                                        placeholder="Choose a reason"
                                        options={REVISE_CTC_REASON_OPTIONS}
                                        value={reason || undefined}
                                        status={reasonError && reason !== 'Other' ? 'error' : undefined}
                                        onChange={onReasonChange}
                                    />
                                    {reasonError && reason !== 'Other' && (
                                        <Text className="text-xs" style={{ color: '#DC2626' }}>
                                            {reasonError}
                                        </Text>
                                    )}
                                </Flex>
                            </Flex>
                            {reason === 'Other' && (
                                <Flex vertical gap={4}>
                                    <Input
                                        style={{ maxWidth: 400 }}
                                        placeholder="Describe the reason"
                                        value={customReason}
                                        status={reasonError ? 'error' : undefined}
                                        onChange={e => onCustomReasonChange(e.target.value)}
                                    />
                                    {reasonError && (
                                        <Text className="text-xs" style={{ color: '#DC2626' }}>
                                            {reasonError}
                                        </Text>
                                    )}
                                </Flex>
                            )}
                        </Flex>
                    </Card>
                </Col>
            </Row>

            <Card
                size="small"
                title={`Employees (${tickedCount} selected)`}
                extra={
                    <Flex align="center" gap={8}>
                        <Input
                            style={{ width: 300 }}
                            placeholder="Search by name, ID or department"
                            allowClear
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />
                        <Tooltip title={previewHint}>
                            {/* span: a disabled button swallows hover, so the tooltip needs a wrapper */}
                            <span>
                                <Button
                                    type="primary"
                                    danger
                                    disabled={!canPreview}
                                    loading={previewing}
                                    onClick={onPreview}
                                >
                                    Preview {pluralize(tickedCount, 'revision')}
                                </Button>
                            </span>
                        </Tooltip>
                    </Flex>
                }
            >
                {rows.length === 0 && scope === 'SELECTED' && (
                    <Alert className="mb-3" type="info" showIcon message="Choose employees above to list them here." />
                )}
                <Table<ChooseRow>
                    size="small"
                    rowKey="employeeId"
                    columns={columns}
                    dataSource={filteredRows}
                    scroll={{ x: 900 }}
                    rowSelection={{
                        selectedRowKeys: rows.filter(r => r.ticked).map(r => r.employeeId),
                        preserveSelectedRowKeys: true,
                        getCheckboxProps: row => ({ disabled: !isSelectable(row), 'aria-label': `Revise ${row.name}` }),
                        onSelect: (row, selected) => onToggle(row.employeeId, selected),
                        // The table's own header box only covers the visible page, which hid
                        // ticks on other pages and didn't undo what "All active employees" ticked.
                        // This one covers the whole list (or just the search matches).
                        columnTitle: (
                            <Checkbox
                                aria-label={search.trim() ? 'Tick all matching employees' : 'Tick all employees'}
                                disabled={headerRows.length === 0}
                                checked={allHeaderTicked}
                                indeterminate={someHeaderTicked && !allHeaderTicked}
                                onChange={() =>
                                    onToggleAll(
                                        headerRows.map(r => r.employeeId),
                                        !allHeaderTicked
                                    )
                                }
                            />
                        ),
                    }}
                    pagination={{
                        current: page,
                        pageSize,
                        size: 'small',
                        align: 'end',
                        pageSizeOptions: PAGE_SIZES,
                        showSizeChanger: true,
                        showTotal: (total, [from, to]) => `${from}–${to} of ${total}`,
                        onChange: (nextPage, nextSize) => {
                            setPage(nextSize !== pageSize ? 1 : nextPage);
                            setPageSize(nextSize);
                        },
                    }}
                />
            </Card>
        </Flex>
    );
};

export default ChooseStep;
