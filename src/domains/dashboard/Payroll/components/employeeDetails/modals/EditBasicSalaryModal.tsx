import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Alert, Button, Flex, InputNumber, Modal, Radio, Typography } from 'antd';

import { formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';

import {
    companyBasisLabel,
    companyBasisSuffix,
} from '../../../utils/ctcCalculator/companyBasicRule';
import { isBasicSalaryCompliant } from '../../../utils/ctcCalculator/isBasicSalaryCompliant';
import { labourCodeWages } from '../../../utils/ctcCalculator/pfWages';
import { CtcBreakdown, CtcEarningComponent } from '../../../utils/ctcCalculator/types';

const { Text } = Typography;

const fmtRupees = (amount: number) =>
    `₹ ${formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount))}`;

// Waits this long after the last keystroke before asking the server for the preview.
const PREVIEW_DEBOUNCE_MS = 400;

// Used only by the hidden HRA / Other Allowance / Gross / PF / take-home preview lines below.
// const isPfDeduction = (name?: string) => name === 'Provident Fund (PF)';
// const employeePfOf = (b: CtcBreakdown) =>
//     b.deductions?.find(d => isPfDeduction(d.deductionName))?.calculatedAmount || 0;
// const employerPfOf = (b: CtcBreakdown) => b.employerPf?.total || 0;
// const sameMoney = (a: number, b: number) => roundMoney(a || 0) === roundMoney(b || 0);

export type BasicSalaryPreviewResult =
    | { success: true; data: CtcBreakdown }
    | { success: false; errorMessage: string };

interface EditBasicSalaryModalProps {
    open: boolean;
    breakdown: CtcBreakdown;
    isLoading?: boolean;
    onCancel: () => void;
    // The employee's breakdown as the Salary Structure tab will read it once this edit is
    // saved — worked out by the server with the save's own calculation (it holds the agreed
    // CTC, so a higher Basic also moves employer PF, Gross and take-home). Saves nothing.
    onPreview: (payload: BasicSalaryEdit) => Promise<BasicSalaryPreviewResult>;
    // Returns `true` on success (modal closes) or an error message string to show inline.
    onSave: (payload: BasicSalaryEdit) => Promise<true | string>;
}

export interface BasicSalaryEdit {
    calculationType: 'FIXED' | 'PERCENTAGE';
    amountPercentage: number;
    // The company's own rule was chosen — Basic follows it and moves with it.
    followCompanyRule?: boolean;
}

interface EffectiveRule {
    calculationType?: string;
    calculationBasis?: string;
    calculationBasedOn?: string;
    calculationBasedOnName?: string | null;
    amountPercentage?: number;
}

// The rule to actually resolve a component with — its globalRule (the org's live
// template, e.g. HRA "50% of Basic") when it overrides one, falling back to its own
// definition otherwise. Real hired employees have HRA frozen as a FIXED snapshot at
// hire, so resolving against the component's own definition would leave it unchanged
// when Basic moves — re-deriving from the org's rule instead matches exactly what
// redistributeBasicSalary (payroll/src/models/use-cases/salaryComponent.js) now persists.
const effectiveRule = (component: CtcEarningComponent): EffectiveRule =>
    component.globalRule || {
        calculationType: component.calculationType,
        calculationBasis: component.calculationBasis,
        calculationBasedOn: component.calculationBasedOn,
        amountPercentage: component.amountPercentage,
    };

const previewRedistribution = (
    earnings: CtcEarningComponent[],
    newBasicAmount: number,
    grossSalary: number,
    monthlyCtc: number
) => {
    const basicComponent = earnings.find(e => e.componentName === 'Basic Salary');
    const balancingComponent = earnings.find(e => e.calculationType === 'BALANCING');
    if (!basicComponent || !balancingComponent) return null;

    const amountCache = new Map<string, number>([[basicComponent.id, newBasicAmount]]);
    const resolve = (component?: CtcEarningComponent): number => {
        if (!component) return 0;
        if (amountCache.has(component.id)) return amountCache.get(component.id) as number;
        const rule = effectiveRule(component);
        let amount = 0;
        if (rule.calculationType === 'FIXED') {
            amount = rule.amountPercentage || 0;
        } else if (rule.calculationType === 'PERCENTAGE') {
            if (rule.calculationBasis === 'CTC') {
                amount = ((rule.amountPercentage || 0) / 100) * monthlyCtc;
            } else if (rule.calculationBasis === 'BASIC_SALARY') {
                amount = ((rule.amountPercentage || 0) / 100) * newBasicAmount;
            } else if (rule.calculationBasis === 'GROSS_SALARY') {
                amount = ((rule.amountPercentage || 0) / 100) * grossSalary;
            } else {
                // Both the templated (globalRule.calculationBasedOnName) and standalone
                // (component's own calculationBasedOn) shapes now resolve their COMPONENT-
                // basis reference to a stable componentName, never a raw id — see
                // mergeComponents.js/reviseSalary.js's earnings-construction, which always
                // resolves it before this ever reaches the frontend.
                const base = earnings.find(
                    o =>
                        o.componentName === (rule.calculationBasedOnName || rule.calculationBasedOn)
                );
                amount = ((rule.amountPercentage || 0) / 100) * resolve(base);
            }
        }
        amountCache.set(component.id, amount);
        return amount;
    };

    const nonBalancing = earnings.filter(
        e => e.calculationType !== 'BALANCING' && e !== basicComponent
    );
    const resolved = nonBalancing.map(e => ({ component: e, amount: resolve(e) }));
    const othersTotal = resolved.reduce((sum, r) => sum + r.amount, 0);
    // Mirrors the backend's `availableForBasic` (redistributeBasicSalary) — Gross minus every
    // other earning, i.e. what's left to split between Basic and the Balancing component.
    const available = grossSalary - othersTotal;
    const specialAllowance = available - newBasicAmount;

    // HRA is the one percentage-of-Basic earning called out explicitly (matching the
    // product's exact copy — "HRA (50% of Basic) becomes ₹X / month with it.") — any other
    // %-of-Basic components (e.g. a Medical Allowance) still correctly feed into
    // specialAllowance above, just without their own callout line. Checked via its
    // EFFECTIVE rule so a frozen-FIXED HRA that overrides a %-of-Basic template still
    // shows here, matching what actually gets persisted. A "% of Basic" rule can arrive
    // as either calculationBasis: 'BASIC_SALARY' directly, or as calculationBasis:
    // 'COMPONENT' with calculationBasedOnName pointing at "Basic Salary" (how a global
    // template expresses "50% of Basic" via the general COMPONENT-basis mechanism) — both
    // mean the same thing here, so both are recognized.
    const hra = resolved.find(r => {
        if (r.component.componentName !== 'House Rent Allowance') return false;
        const rule = effectiveRule(r.component);
        if (rule.calculationType !== 'PERCENTAGE') return false;
        return (
            rule.calculationBasis === 'BASIC_SALARY' ||
            rule.calculationBasedOnName === 'Basic Salary'
        );
    });
    const hraPercentage = hra ? effectiveRule(hra.component).amountPercentage : undefined;

    return {
        hra,
        hraPercentage,
        specialAllowance,
        available,
        balancingName: balancingComponent.componentName,
    };
};

// Basic's basis is the company's (HR Settings › Salary Components) — this modal never
// switches it. COMPANY = a percentage on the company basis (or the company's fixed amount);
// FIXED = a rupee Basic for this employee.
type Mode = 'COMPANY' | 'FIXED';

const EditBasicSalaryModal = ({
    open,
    breakdown,
    isLoading = false,
    onCancel,
    onPreview,
    onSave,
}: EditBasicSalaryModalProps) => {
    const basicComponent = breakdown.earnings.find(e => e.componentName === 'Basic Salary');
    // The Balancing component's name is configurable (e.g. "Other Allowances" instead of
    // the default "Special Allowance") — read it from the actual structure.
    const balancingName =
        breakdown.earnings.find(e => e.calculationType === 'BALANCING')?.componentName ||
        'Special Allowance';
    const companyRule = breakdown.companyBasicRule ?? null;
    const companyIsPercentage = companyRule?.calculationType === 'PERCENTAGE';
    // annualCTC is the committed (agreed) CTC — same base the backend resolves against.
    const monthlyCtc = breakdown.annualCTC / 12;
    // No committed CTC yet (annualCTC 0) — nothing for a "% of CTC" company basis to resolve against.
    const companyOptionDisabled =
        !companyRule || (companyRule.calculationBasis === 'CTC' && !(monthlyCtc > 0));

    // Opens on what the employee's Basic is right now: the company rule, their own
    // percentage on it, or their own fixed amount (a stored FIXED Basic that doesn't follow
    // the company rule).
    const ownPercentage =
        basicComponent?.calculationType === 'PERCENTAGE' &&
        basicComponent.calculationBasis === companyRule?.calculationBasis
            ? basicComponent.amountPercentage
            : undefined;
    const opensOnCompany =
        !companyOptionDisabled &&
        (breakdown.basicFollowsCompanyRule || basicComponent?.calculationType === 'PERCENTAGE');

    const [mode, setMode] = useState<Mode>(opensOnCompany ? 'COMPANY' : 'FIXED');
    const [percentValue, setPercentValue] = useState<number | null>(
        ownPercentage ?? companyRule?.amountPercentage ?? null
    );
    const [fixedValue, setFixedValue] = useState<number | null>(breakdown.basicSalary || null);
    const [error, setError] = useState<string | null>(null);

    const isPercentage = mode === 'COMPANY' && companyIsPercentage;
    const percentageBase =
        companyRule?.calculationBasis === 'CTC' ? monthlyCtc : breakdown.grossSalary;
    let amount = fixedValue;
    if (mode === 'COMPANY') {
        amount = companyIsPercentage ? percentValue : (companyRule?.amountPercentage ?? null);
    }
    let newBasicAmount = null;
    if (amount !== null) {
        newBasicAmount = isPercentage ? ((amount || 0) / 100) * percentageBase : amount;
    }
    // The company's own percentage (or amount) means following the company rule; any other
    // percentage is the employee's own, kept when the company changes only its percentage.
    const followsCompanyRule =
        mode === 'COMPANY' &&
        !!companyRule &&
        amount !== null &&
        (!companyIsPercentage || roundMoney(amount) === roundMoney(companyRule.amountPercentage));

    // Local working on today's Gross — only for the instant "doesn't fit" check (the save
    // runs the same check on today's Gross) and HRA's percentage label. Every figure shown
    // comes from the server preview below.
    const preview = useMemo(() => {
        if (newBasicAmount === null) return null;
        return previewRedistribution(
            breakdown.earnings,
            newBasicAmount,
            breakdown.grossSalary,
            monthlyCtc
        );
    }, [newBasicAmount, breakdown.earnings, breakdown.grossSalary, monthlyCtc]);

    // The Balancing component (Special/Other Allowance) must never go negative — block
    // Save client-side too, rather than relying solely on the backend's rejection, so the
    // error shows up before a round trip. Mirrors EditEarningComponentModal's fitError.
    const fitError =
        preview && preview.specialAllowance < 0
            ? `This doesn't fit: after Basic and the other components, only ${fmtRupees(
                  Math.max(0, preview.available)
              )} / month of this CTC is left. Reduce the percentage, or increase the Gross.`
            : null;

    const request: BasicSalaryEdit | null =
        amount === null
            ? null
            : {
                  calculationType: isPercentage ? 'PERCENTAGE' : 'FIXED',
                  amountPercentage: amount,
                  ...(followsCompanyRule && { followCompanyRule: true }),
              };
    const requestKey = request && !fitError ? JSON.stringify(request) : null;

    // The server's preview for the value entered — the breakdown the tab will show after
    // Save. Only the latest request's answer is kept.
    const [serverPreview, setServerPreview] = useState<{
        key: string;
        data?: CtcBreakdown;
        error?: string;
    } | null>(null);
    const latestKey = useRef<string | null>(null);
    // Held in a ref so a parent re-render (a new function each time) doesn't restart the wait.
    const onPreviewRef = useRef(onPreview);
    onPreviewRef.current = onPreview;
    useEffect(() => {
        latestKey.current = requestKey;
        if (!requestKey) return undefined;
        const timer = setTimeout(async () => {
            const result = await onPreviewRef.current(JSON.parse(requestKey));
            if (latestKey.current !== requestKey) return;
            setServerPreview(
                result.success
                    ? { key: requestKey, data: result.data }
                    : { key: requestKey, error: result.errorMessage }
            );
        }, PREVIEW_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [requestKey]);
    const after = serverPreview?.key === requestKey ? serverPreview.data : undefined;
    const previewError = serverPreview?.key === requestKey ? serverPreview.error : undefined;
    const previewPending = !!requestKey && !after && !previewError;

    // Used only by the hidden preview lines below (only the Basic Salary change is shown).
    // const balancingAfter = after?.earnings.find(e => e.componentName === balancingName)?.calculatedAmount;
    // const hraAfter = after?.earnings.find(e => e.componentName === 'House Rent Allowance')?.calculatedAmount;
    // const pfEmployeeAfter = after ? employeePfOf(after) : 0;
    // const pfEmployerAfter = after ? employerPfOf(after) : 0;
    // const pfUnchanged =
    //     sameMoney(pfEmployeeAfter, employeePfOf(breakdown)) &&
    //     sameMoney(pfEmployerAfter, employerPfOf(breakdown));
    // The agreed CTC the save holds fixed.
    const ctcHeld = monthlyCtc > 0 ? monthlyCtc : breakdown.costToCompany;

    // Below 50% of Gross is a compliance concern, not something to block saving over —
    // matches the CTC Calculator/Revise Salary preview's identical non-blocking warning
    // (calculateCtcBreakdown.ts) so all four edit-Basic-Salary surfaces agree. Tested against
    // the Basic and Gross the save will produce, and the just-ENTERED rule first (see
    // isBasicSalaryCompliant's doc comment) — "50% of Gross" can never be non-compliant,
    // whatever the amounts round to — nor can "50% of CTC", since Gross never exceeds CTC.
    const belowFloorWarning =
        after &&
        !isBasicSalaryCompliant(
            // Wages for the 50% test = Basic + Dearness Allowance (never a PF-wages-ticked HRA).
            labourCodeWages(after.earnings, after.basicSalary),
            after.grossSalary,
            isPercentage ? (amount ?? undefined) : undefined
        )
            ? 'The Basic Salary is below 50% of Gross. You may not be compliant as per the labor codes. Please double check before proceeding.'
            : null;

    const handleSave = async () => {
        if (!request || fitError || !after) return;
        const result = await onSave(request);
        if (result === true) {
            onCancel();
        } else {
            setError(result);
        }
    };

    return (
        <Modal
            title="Edit Basic Salary"
            open={open}
            onCancel={onCancel}
            footer={[
                <Button key="cancel" onClick={onCancel}>
                    Cancel
                </Button>,
                <Button
                    key="save"
                    type="primary"
                    loading={isLoading}
                    // Saved only once the preview shows what Save will do.
                    disabled={amount === null || !!fitError || !after}
                    onClick={handleSave}
                >
                    Save
                </Button>,
            ]}
        >
            <Flex vertical gap={12} className="py-2">
                <Text className="text-xs" style={{ color: '#535862' }}>
                    CTC stays fixed at {fmtRupees(ctcHeld)} / month — {balancingName} absorbs
                    this change.
                </Text>

                <Radio.Group
                    value={mode}
                    onChange={e => {
                        setMode(e.target.value);
                        setError(null);
                    }}
                >
                    <Radio value="COMPANY" disabled={companyOptionDisabled}>
                        {companyRule ? companyBasisLabel(companyRule) : 'Company rule'}
                    </Radio>
                    <Radio value="FIXED">Fixed amount</Radio>
                </Radio.Group>

                {mode === 'COMPANY' && companyRule && isPercentage && (
                    <InputNumber
                        className="w-full"
                        min={0}
                        max={100}
                        controls={false}
                        suffix={companyBasisSuffix(companyRule)}
                        value={percentValue}
                        onChange={value => {
                            setPercentValue(value);
                            setError(null);
                        }}
                    />
                )}
                {mode === 'COMPANY' && companyRule && !isPercentage && (
                    <Text className="text-sm" style={{ color: '#181D27' }}>
                        {fmtRupees(companyRule.amountPercentage)} / month, set in HR Settings
                    </Text>
                )}
                {mode === 'FIXED' && (
                    <InputNumber
                        className="w-full"
                        prefix={<span className="text-textGreyColor text-sm pr-1">₹</span>}
                        min={0}
                        value={fixedValue}
                        onChange={value => {
                            setFixedValue(value);
                            setError(null);
                        }}
                    />
                )}

                {previewPending && (
                    <Text className="text-xs" style={{ color: '#717680' }}>
                        Working out the change…
                    </Text>
                )}
                {after && (
                    <>
                        <Text className="text-xs" style={{ color: '#535862' }}>
                            Basic Salary becomes {fmtRupees(after.basicSalary)} / month
                            {followsCompanyRule && ' and follows the company rule from now on.'}
                            {!followsCompanyRule &&
                                isPercentage &&
                                ` and will follow ${companyRule?.calculationBasis === 'CTC' ? 'CTC' : 'Gross'} automatically from now on. This percentage is kept if the company changes its own.`}
                            {!followsCompanyRule && !isPercentage && '.'}
                        </Text>
                        {/* Hidden — only the Basic Salary change is shown.
                        {preview?.hra && hraAfter !== undefined && (
                            <Text className="text-xs" style={{ color: '#535862' }}>
                                HRA ({preview.hraPercentage}% of Basic) becomes {fmtRupees(hraAfter)} /
                                month with it.
                            </Text>
                        )}
                        {balancingAfter !== undefined && (
                            <Text className="text-xs" style={{ color: '#535862' }}>
                                {balancingName} becomes {fmtRupees(balancingAfter)} / month.
                            </Text>
                        )}
                        <Text className="text-xs" style={{ color: '#535862' }}>
                            {sameMoney(after.grossSalary, breakdown.grossSalary)
                                ? `Gross stays ${fmtRupees(after.grossSalary)} / month.`
                                : `Gross becomes ${fmtRupees(after.grossSalary)} / month.`}
                        </Text>
                        {(pfEmployeeAfter > 0 || pfEmployerAfter > 0) && (
                            <Text className="text-xs" style={{ color: '#535862' }}>
                                PF {pfUnchanged ? 'stays' : 'becomes'} {fmtRupees(pfEmployeeAfter)} employee +{' '}
                                {fmtRupees(pfEmployerAfter)} employer / month.
                            </Text>
                        )}
                        {!sameMoney(after.netTakeHome, breakdown.netTakeHome) && (
                            <Text className="text-xs" style={{ color: '#535862' }}>
                                Take-home (before income tax) becomes {fmtRupees(after.netTakeHome)} /
                                month.
                            </Text>
                        )}
                        */}
                    </>
                )}
                {belowFloorWarning && <Alert type="warning" showIcon message={belowFloorWarning} />}
                {fitError && <Alert type="error" showIcon message={fitError} />}
                {previewError && <Alert type="error" showIcon message={previewError} />}
                {error && (
                    <Text type="danger" className="text-sm">
                        {error}
                    </Text>
                )}
            </Flex>
        </Modal>
    );
};

export default EditBasicSalaryModal;
