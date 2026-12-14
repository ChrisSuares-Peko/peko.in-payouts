import React, { useEffect, useState } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Modal, Space, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';
import { formatNumberWithLocalStringWithoutDecimalPoint } from '@utils/priceFormat';

import {
    confirmNoPreviousEmployer,
    removePreviousEmployer,
    savePreviousEmployer,
} from '../../api/employeeSalaryApi/employeeSalary';
import { PreviousEmployerCard as PreviousEmployerCardData } from '../../types/salaryProfileTypes/employeeSalaryTable';

const { Text } = Typography;

const MUTED = '#717680';
const LABEL = '#414651';
const NAME_MAX = 80;
const MAX_SALARY = 1000000000; // ₹100,00,00,000 — same cap as the API

const rupees = (amount: number) => `₹ ${formatNumberWithLocalStringWithoutDecimalPoint(amount)}`;

const TIPS = {
    period: '1 April to the day before the date of joining on the profile. Enter everything the previous employer paid and deducted in this period, including their part of the joining month.',
    salary: "Gross salary from the previous employer's payslips or exit tax computation. It is added to the year's salary so the slabs and the rebate run on the whole year.",
    tds: "Taken off the year's tax; the balance is spread over the months left here.",
};

// White tooltip, as on the prototype.
const InfoTip = ({ title }: { title: string }) => (
    <Tooltip title={title} color="#FFFFFF" overlayInnerStyle={{ color: '#414651' }}>
        <InfoCircleOutlined style={{ color: '#98A2B3', cursor: 'help' }} />
    </Tooltip>
);

// Indian digit grouping on a digits-only text (1,00,000).
const groupDigits = (digits: string) => {
    const clean = digits.replace(/^0+(?=\d)/, '');
    const lastThree = clean.slice(-3);
    const rest = clean.slice(0, -3);
    return rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
};

// Whatever was typed stays on screen — a minus sign, paise or letters are shown in red and
// block Save rather than being stripped or rounded.
type ParsedAmount = { value: number | null; error: string | null };
const parseAmount = (text: string): ParsedAmount => {
    const raw = text.trim().replace(/,/g, '');
    if (raw === '') return { value: null, error: null };
    if (raw.includes('-')) return { value: null, error: 'Enter the amount without a minus sign.' };
    if (/^\d*\.\d*$/.test(raw)) return { value: null, error: 'Enter whole rupees, without paise.' };
    if (!/^\d+$/.test(raw)) return { value: null, error: 'Enter the amount in digits only.' };
    return { value: Number(raw), error: null };
};
// Re-groups only a clean digits-only entry, so nothing typed is lost or changed.
const displayAmount = (text: string) => (/^[\d,]+$/.test(text) ? groupDigits(text.replace(/,/g, '')) : text);

type FormProps = {
    open: boolean;
    periodLabel: string;
    initial: PreviousEmployerCardData['figures'];
    saving: boolean;
    removing: boolean;
    onCancel: () => void;
    onSave: (values: { employerName: string; salaryPaid: number; tdsDeducted: number }) => void;
    onRemove: () => void;
};

const PreviousEmployerModal = ({ open, periodLabel, initial, saving, removing, onCancel, onSave, onRemove }: FormProps) => {
    const [employerName, setEmployerName] = useState('');
    const [salaryText, setSalaryText] = useState('');
    const [tdsText, setTdsText] = useState('0');

    useEffect(() => {
        if (!open) return;
        setEmployerName(initial?.employerName || '');
        setSalaryText(initial ? groupDigits(String(initial.salaryPaid)) : '');
        setTdsText(initial ? groupDigits(String(initial.tdsDeducted)) : '0');
    }, [open, initial]);

    const salary = parseAmount(salaryText);
    const tds = parseAmount(tdsText);
    let salaryError = salary.error;
    if (!salaryError && salary.value !== null && salary.value <= 0) salaryError = 'Enter a salary of more than ₹ 0.';
    if (!salaryError && salary.value !== null && salary.value > MAX_SALARY) {
        salaryError = 'The salary paid cannot be more than ₹ 100,00,00,000. Check the figure.';
    }
    let tdsError = tds.error;
    if (!tdsError && tds.value !== null && !salaryError && salary.value !== null && tds.value > salary.value) {
        tdsError = `The TDS deducted cannot be more than the ${rupees(salary.value)} the previous employer paid.`;
    }
    const canSave =
        salary.value !== null && tds.value !== null && !salaryError && !tdsError && employerName.trim().length <= NAME_MAX;

    return (
        <Modal
            open={open}
            title="Previous employer this tax year"
            onCancel={onCancel}
            width={560}
            destroyOnClose
            footer={
                <Flex justify="space-between" align="center">
                    <div>
                        {initial && (
                            <Button danger onClick={onRemove} loading={removing} data-testid="previous-employer-remove">
                                Remove
                            </Button>
                        )}
                    </div>
                    <Space>
                        <Button onClick={onCancel}>Cancel</Button>
                        <Button
                            type="primary"
                            danger
                            disabled={!canSave}
                            loading={saving}
                            data-testid="previous-employer-save"
                            onClick={() =>
                                canSave &&
                                onSave({
                                    employerName: employerName.trim(),
                                    salaryPaid: salary.value as number,
                                    tdsDeducted: tds.value as number,
                                })
                            }
                        >
                            Save
                        </Button>
                    </Space>
                </Flex>
            }
        >
            <Flex vertical gap={16} className="pt-2">
                <Flex vertical gap={6}>
                    <Text className="font-medium" style={{ color: LABEL }}>
                        Employer name
                    </Text>
                    <Input
                        data-testid="previous-employer-name"
                        placeholder="Optional, for the record"
                        maxLength={NAME_MAX}
                        value={employerName}
                        onChange={e => setEmployerName(e.target.value)}
                    />
                </Flex>
                <Flex vertical gap={6}>
                    <Flex align="center" gap={6}>
                        <Text className="font-medium" style={{ color: LABEL }}>
                            Period
                        </Text>
                        <InfoTip title={TIPS.period} />
                    </Flex>
                    <Text>{periodLabel}</Text>
                </Flex>
                <Flex vertical gap={6}>
                    <Flex align="center" gap={6}>
                        <Text className="font-medium" style={{ color: LABEL }}>
                            Salary paid in that period
                        </Text>
                        <InfoTip title={TIPS.salary} />
                    </Flex>
                    <Input
                        data-testid="previous-employer-salary"
                        prefix="₹"
                        placeholder="0"
                        inputMode="numeric"
                        status={salaryError ? 'error' : undefined}
                        value={displayAmount(salaryText)}
                        onChange={e => setSalaryText(e.target.value)}
                    />
                    {salaryError && (
                        <Text type="danger" className="text-xs">
                            {salaryError}
                        </Text>
                    )}
                </Flex>
                <Flex vertical gap={6}>
                    <Flex align="center" gap={6}>
                        <Text className="font-medium" style={{ color: LABEL }}>
                            TDS deducted there
                        </Text>
                        <InfoTip title={TIPS.tds} />
                    </Flex>
                    <Input
                        data-testid="previous-employer-tds"
                        prefix="₹"
                        inputMode="numeric"
                        status={tdsError ? 'error' : undefined}
                        value={displayAmount(tdsText)}
                        onChange={e => setTdsText(e.target.value)}
                    />
                    {tdsError && (
                        <Text type="danger" className="text-xs">
                            {tdsError}
                        </Text>
                    )}
                </Flex>
            </Flex>
        </Modal>
    );
};

const FigureRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <Flex justify="space-between" gap={16}>
        <Text style={{ color: MUTED }}>{label}</Text>
        <Text>{value}</Text>
    </Flex>
);

type CardProps = {
    card: PreviousEmployerCardData;
    employeeId: string;
    employeeName: string;
    month: number;
    year: number;
    // Called after a save / remove / confirmation so the drawer, the list and the strip reload.
    onChanged: () => void | Promise<void>;
};

// "Previous employer this tax year" — New Tax Regime joiners (May or later of the tax
// year), between Employee Details and Step 1 of the TDS drawer.
const PreviousEmployerCard = ({ card, employeeId, employeeName, month, year, onChanged }: CardProps) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [formOpen, setFormOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [busy, setBusy] = useState<'save' | 'remove' | 'none' | null>(null);

    const target = { userId, userType: role, employeeId, month, year };
    const toast = (success: boolean, description: string) =>
        dispatch(showToast({ description, variant: success ? 'success' : 'error' }));

    const handleSave = async (values: { employerName: string; salaryPaid: number; tdsDeducted: number }) => {
        setBusy('save');
        const response = await savePreviousEmployer({ ...target, ...values });
        if (response.success) {
            toast(
                true,
                response.message ||
                    `Previous employer saved: ${rupees(values.salaryPaid)} paid, ${rupees(values.tdsDeducted)} TDS deducted. The year's tax now runs on the whole salary.`
            );
            setFormOpen(false);
            await onChanged();
        } else {
            toast(false, response.errorMessage);
        }
        setBusy(null);
    };

    const handleRemove = async () => {
        setBusy('remove');
        const response = await removePreviousEmployer(target);
        if (response.success) {
            toast(true, 'Previous employer removed. TDS is back to the salary this company pays.');
            setFormOpen(false);
            await onChanged();
        } else {
            toast(false, response.errorMessage);
        }
        setBusy(null);
    };

    const handleConfirmNone = async () => {
        setBusy('none');
        const response = await confirmNoPreviousEmployer(target);
        if (response.success) {
            toast(true, 'No previous employer recorded. TDS runs on the salary this company pays.');
            setConfirmOpen(false);
            await onChanged();
        } else {
            toast(false, response.errorMessage);
        }
        setBusy(null);
    };

    const addButton = (
        <Button danger onClick={() => setFormOpen(true)} data-testid="previous-employer-add">
            Add previous employer
        </Button>
    );
    const { figures } = card;
    const enteredBy = figures?.enteredByType === 'EMPLOYEE' ? 'the employee' : 'HR';
    const confirmedBy = card.noPreviousEmployer?.enteredByType === 'EMPLOYEE' ? 'the employee' : 'HR';

    return (
        <Card size="small" bordered className="rounded-2xl" data-testid="previous-employer-card">
            <Space direction="vertical" className="w-full" size={10}>
                <Text strong>Previous employer this tax year</Text>

                {card.status === 'NOT_RECORDED' && (
                    <>
                        <Text className="text-sm" style={{ color: MUTED }}>
                            Joined this tax year. Enter what the previous employer paid and deducted ({card.period.label})
                            so the year&apos;s tax runs on the whole salary, or confirm there was none. Until then the
                            employee is listed on Run Payroll and Reports as not recorded.
                        </Text>
                        {card.editable && (
                            <Space wrap>
                                {addButton}
                                <Button onClick={() => setConfirmOpen(true)} data-testid="previous-employer-none">
                                    No previous employer
                                </Button>
                            </Space>
                        )}
                    </>
                )}

                {card.status === 'FIGURES' && figures && (
                    <>
                        <FigureRow label="Employer" value={figures.employerName || 'Not named'} />
                        <FigureRow label="Period" value={card.period.label} />
                        <FigureRow label="Salary paid there" value={rupees(figures.salaryPaid)} />
                        <FigureRow label="TDS deducted there" value={rupees(figures.tdsDeducted)} />
                        <Text className="text-sm" style={{ color: MUTED }}>
                            Counted in the year&apos;s salary below; the TDS is taken off the year&apos;s tax. Entered by{' '}
                            {enteredBy}.
                        </Text>
                        {card.editable && (
                            <div>
                                <Button onClick={() => setFormOpen(true)} data-testid="previous-employer-edit">
                                    Edit
                                </Button>
                            </div>
                        )}
                    </>
                )}

                {card.status === 'NONE' && (
                    <>
                        <Text className="text-sm" style={{ color: MUTED }}>
                            No previous employer this tax year, confirmed by {confirmedBy}
                            {card.noPreviousEmployer?.confirmedAt
                                ? ` on ${dayjs(card.noPreviousEmployer.confirmedAt).format('D MMM YYYY')}`
                                : ''}
                            . TDS runs on the salary this company pays.
                        </Text>
                        {card.editable && <div>{addButton}</div>}
                    </>
                )}
            </Space>

            <PreviousEmployerModal
                open={formOpen}
                periodLabel={card.period.label}
                initial={figures}
                saving={busy === 'save'}
                removing={busy === 'remove'}
                onCancel={() => setFormOpen(false)}
                onSave={handleSave}
                onRemove={handleRemove}
            />

            <Modal
                open={confirmOpen}
                title={`No previous employer for ${employeeName || 'this employee'}?`}
                onCancel={() => setConfirmOpen(false)}
                width={400}
                footer={
                    <Space>
                        <Button type="primary" danger loading={busy === 'none'} onClick={handleConfirmNone}>
                            Yes
                        </Button>
                        <Button onClick={() => setConfirmOpen(false)}>No</Button>
                    </Space>
                }
            >
                <Text>
                    Confirm that {employeeName || 'this employee'} was not employed anywhere between {card.period.label}
                    . TDS will run on the salary this company pays. You can still add a previous employer later.
                </Text>
            </Modal>
        </Card>
    );
};

export default PreviousEmployerCard;
