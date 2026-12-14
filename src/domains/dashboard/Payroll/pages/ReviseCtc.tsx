import { useCallback, useEffect, useMemo, useState } from 'react';

import { Alert, Button, ConfigProvider, Flex, Modal, Skeleton, Typography } from 'antd';
import { Content } from 'antd/es/layout/layout';
import dayjs, { Dayjs } from 'dayjs';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import {
    applyBulkRevisionApi,
    BulkRevisionApplyResponse,
    BulkRevisionPreviewResponse,
    getRevisionCandidatesApi,
    previewBulkRevisionApi,
    RevisionCandidatesResponse,
} from '../api/reviseCtc';
import ChooseStep, { ChooseRow, ScopeType } from '../components/ReviseCtc/ChooseStep';
import DoneStep from '../components/ReviseCtc/DoneStep';
import ReviewStep from '../components/ReviseCtc/ReviewStep';
import {
    AMOUNT_MAX,
    describeRule,
    describeRuleAmount,
    formatRevisionDate,
    formatRupees,
    isRevisedOnOrAfter,
    PERCENT_MAX,
    PERCENT_MIN,
    PF_CEILING_PRESET_PARAM,
    pluralize,
    RevisionRule,
    ruleNewCtc,
} from '../utils/reviseCtc/reviseCtc';

const { Title, Text } = Typography;

type Step = 'CHOOSE' | 'REVIEW' | 'DONE';

const INTRO =
    'Choose the employees, set the increase and the date, then check each new CTC before it is saved. Every revision lands on the employee’s profile with its history, and can be undone there one at a time.';

function ReviseCtc() {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const isPreset = new URLSearchParams(location.search).get('preset') === PF_CEILING_PRESET_PARAM;

    const [step, setStep] = useState<Step>('CHOOSE');
    const [candidates, setCandidates] = useState<RevisionCandidatesResponse | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [scope, setScope] = useState<ScopeType>('ALL');
    const [departmentId, setDepartmentId] = useState<string | null>(null);
    const [designation, setDesignation] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [rule, setRule] = useState<RevisionRule>({ type: 'PERCENT', value: null });
    const [effectiveDate, setEffectiveDate] = useState<Dayjs | null>(null);
    const [reason, setReason] = useState('');
    const [customReason, setCustomReason] = useState('');
    // Set once Preview is clicked without a reason; the message clears itself when one is given.
    const [showReasonError, setShowReasonError] = useState(false);
    // Only what HR changed by hand: a tick/untick, or an overtyped New CTC. Everything else
    // follows the rule and the date (an employee revised on/after the date starts unticked).
    const [tickOverrides, setTickOverrides] = useState<Record<string, boolean>>({});
    const [ctcOverrides, setCtcOverrides] = useState<Record<string, number>>({});

    const [preview, setPreview] = useState<BulkRevisionPreviewResponse | null>(null);
    const [previewing, setPreviewing] = useState(false);
    const [applyResult, setApplyResult] = useState<BulkRevisionApplyResponse | null>(null);
    const [applying, setApplying] = useState(false);

    const resetChoices = useCallback(() => {
        setScope('ALL');
        setDepartmentId(null);
        setDesignation(null);
        setSelectedIds([]);
        setRule({ type: 'PERCENT', value: null });
        setEffectiveDate(null);
        setReason('');
        setCustomReason('');
        setShowReasonError(false);
        setTickOverrides({});
        setCtcOverrides({});
        setPreview(null);
        setApplyResult(null);
    }, []);

    const loadCandidates = useCallback(async () => {
        setCandidates(null);
        setLoadError(null);
        const result = await getRevisionCandidatesApi({
            userId,
            userType: role,
            preset: isPreset ? 'PF_CEILING' : undefined,
        });
        if (!result.success) {
            setLoadError(result.errorMessage);
            return;
        }
        setCandidates(result.data);
        if (result.data.preset) {
            setRule({ type: 'PF_CEILING', value: null });
            setEffectiveDate(dayjs(result.data.preset.effectiveDate));
            setReason(result.data.preset.reason);
        }
    }, [userId, role, isPreset]);

    useEffect(() => {
        resetChoices();
        setStep('CHOOSE');
        loadCandidates();
    }, [loadCandidates, resetChoices]);

    const finalReason = reason === 'Other' ? customReason.trim() : reason;

    const rows: ChooseRow[] = useMemo(() => {
        if (!candidates) return [];
        let inScope = candidates.employees;
        if (scope === 'DEPARTMENT') inScope = departmentId ? inScope.filter(e => e.departmentId === departmentId) : [];
        if (scope === 'DESIGNATION') inScope = designation ? inScope.filter(e => e.designation === designation) : [];
        if (scope === 'SELECTED') {
            const chosen = new Set(selectedIds);
            inScope = inScope.filter(e => chosen.has(e.employeeId));
        }
        // "All active employees" (the page's opening scope) starts with nobody ticked — HR
        // ticks who to revise. Picking a department/designation/specific employees is itself
        // the choice, so those rows start ticked, as does the PF-ceiling preset's list of
        // affected employees.
        const startTicked = scope !== 'ALL' || !!candidates.preset;
        return inScope.map(e => {
            const selectable = e.currentAnnualCTC != null && !e.error;
            const revisedOnOrAfter = isRevisedOnOrAfter(e.latestRevision?.effectiveFrom, effectiveDate);
            const overridden = Object.prototype.hasOwnProperty.call(ctcOverrides, e.employeeId);
            return {
                ...e,
                revisedOnOrAfter,
                ticked: selectable && (tickOverrides[e.employeeId] ?? (startTicked && !revisedOnOrAfter)),
                newCtc: overridden
                    ? ctcOverrides[e.employeeId]
                    : ruleNewCtc(rule, e.currentAnnualCTC, e.pfCeiling?.annualIncrease),
            };
        });
    }, [candidates, scope, departmentId, designation, selectedIds, effectiveDate, tickOverrides, ctcOverrides, rule]);

    const tickedRows = rows.filter(r => r.ticked);
    // A typed New CTC stands on its own, so the Increase is only needed for ticked rows
    // still waiting on the rule's figure. Name whatever is missing next to the button.
    const missing: string[] = [];
    if (tickedRows.length === 0) missing.push('tick at least one employee');
    else if (tickedRows.some(r => r.newCtc == null || !(r.newCtc > 0))) {
        missing.push(rule.type === 'PF_CEILING' ? 'a New CTC for every ticked employee' : 'the increase, or a New CTC for every ticked employee');
    }
    if (!effectiveDate) missing.push('the effective date');
    // The reason doesn't disable Preview — clicking Preview without one shows an inline error
    // under the Reason field instead (showReasonError), so the button reads as usable.
    const reasonMessage = reason === 'Other'
        ? 'Please describe the reason to continue.'
        : 'Please select a reason to continue.';
    const reasonError = showReasonError && !finalReason ? reasonMessage : null;
    // Backstop for the fields' own key guards: never preview figures outside the limits.
    const outOfRange: string[] = [];
    if (rule.type === 'PERCENT' && rule.value != null && (rule.value < PERCENT_MIN || rule.value > PERCENT_MAX)) {
        outOfRange.push(`Keep the increase between ${PERCENT_MIN}% and ${PERCENT_MAX}%.`);
    }
    if (tickedRows.some(r => r.newCtc != null && r.newCtc > AMOUNT_MAX)) {
        outOfRange.push('A New CTC is too large; check the figures typed in.');
    }
    const canPreview = missing.length === 0 && outOfRange.length === 0;
    const previewHint = canPreview
        ? undefined
        : [missing.length ? `To preview, add ${missing.join(', ')}.` : '', ...outOfRange].filter(Boolean).join(' ');

    const requestBody = useCallback(
        (employeeRows: { employeeId: string; newAnnualCTC: number }[]) => ({
            userId,
            userType: role,
            effectiveDate: effectiveDate ? effectiveDate.format('YYYY-MM-DD') : '',
            reason: finalReason,
            rows: employeeRows,
        }),
        [userId, role, effectiveDate, finalReason]
    );

    const handlePreview = async () => {
        if (!finalReason) {
            setShowReasonError(true);
            return;
        }
        setPreviewing(true);
        const result = await previewBulkRevisionApi(
            requestBody(tickedRows.map(r => ({ employeeId: r.employeeId, newAnnualCTC: r.newCtc as number })))
        );
        setPreviewing(false);
        if (!result.success) {
            dispatch(showToast({ description: result.errorMessage, variant: 'error' }));
            return;
        }
        setPreview(result.data);
        setStep('REVIEW');
        window.scrollTo({ top: 0 });
    };

    const dateLabel = effectiveDate ? formatRevisionDate(effectiveDate) : '';
    const reviewHeading = preview
        ? `${pluralize(preview.summary.includedCount, 'employee')} · ${describeRule(rule)} from ${dateLabel} · ${formatRupees(
            Math.abs(preview.summary.totalAnnualIncrease)
        )} ${preview.summary.totalAnnualIncrease < 0 ? 'less' : 'more'} a year in all`
        : '';

    const apply = async () => {
        if (!preview) return;
        setApplying(true);
        const included = preview.rows.filter(r => r.included);
        const result = await applyBulkRevisionApi(
            requestBody(included.map(r => ({ employeeId: r.employeeId, newAnnualCTC: r.newAnnualCTC })))
        );
        setApplying(false);
        if (!result.success) {
            dispatch(showToast({ description: result.errorMessage, variant: 'error' }));
            return;
        }
        setApplyResult(result.data);
        setStep('DONE');
        window.scrollTo({ top: 0 });
    };

    const confirmApply = () => {
        if (!preview) return;
        const count = preview.summary.includedCount;
        Modal.confirm({
            title: `Revise ${count} ${count === 1 ? 'CTC' : 'CTCs'} ${describeRuleAmount(rule)} from ${dateLabel}?`,
            content: (
                <Flex vertical gap={4}>
                    <Text>Reason: {preview.reason}</Text>
                    {preview.summary.arrearsCount > 0 && (
                        <Text>
                            {pluralize(preview.summary.arrearsCount, 'employee')} will get arrears of{' '}
                            {formatRupees(preview.summary.totalArrears)} in all for months already paid.
                        </Text>
                    )}
                </Flex>
            ),
            okText: `Revise ${count} ${count === 1 ? 'CTC' : 'CTCs'}`,
            okButtonProps: { danger: true },
            cancelText: 'Cancel',
            onOk: apply,
        });
    };

    const backToEmployees = () => navigate(`/${paths.payroll.index}/${paths.payroll.employees}`);

    const reviseMore = () => {
        resetChoices();
        setStep('CHOOSE');
        // Drop the preset and reload, so everyone just revised now reads "Revised from …".
        if (isPreset) navigate(`/${paths.payroll.index}/${paths.payroll.employees}/${paths.payroll.reviseCtc}`);
        else loadCandidates();
    };

    let body: React.ReactNode;
    if (loadError) {
        body = (
            <Alert
                type="error"
                showIcon
                message={loadError}
                action={
                    <Button size="small" onClick={loadCandidates}>
                        Try again
                    </Button>
                }
            />
        );
    } else if (!candidates) {
        body = <Skeleton active paragraph={{ rows: 8 }} />;
    } else if (step === 'REVIEW' && preview) {
        body = (
            <ReviewStep
                preview={preview}
                heading={reviewHeading}
                applying={applying}
                onBack={() => setStep('CHOOSE')}
                onApply={confirmApply}
            />
        );
    } else if (step === 'DONE' && applyResult) {
        body = <DoneStep result={applyResult} onBackToEmployees={backToEmployees} onReviseMore={reviseMore} />;
    } else {
        body = (
            <ChooseStep
                candidates={candidates}
                rows={rows}
                isPreset={!!candidates.preset}
                scope={scope}
                onScopeChange={setScope}
                departmentId={departmentId}
                onDepartmentChange={setDepartmentId}
                designation={designation}
                onDesignationChange={setDesignation}
                selectedIds={selectedIds}
                onSelectedIdsChange={setSelectedIds}
                rule={rule}
                onRuleChange={next => {
                    // A new Increase (or clearing it) redraws every New CTC from the rule, so
                    // figures typed into rows are dropped. An unchanged rule (e.g. on blur) keeps them.
                    if (next.type === rule.type && next.value === rule.value) return;
                    setRule(next);
                    setCtcOverrides({});
                }}
                effectiveDate={effectiveDate}
                onEffectiveDateChange={setEffectiveDate}
                reason={reason}
                onReasonChange={setReason}
                customReason={customReason}
                onCustomReasonChange={setCustomReason}
                onToggle={(employeeId, ticked) => setTickOverrides(prev => ({ ...prev, [employeeId]: ticked }))}
                onToggleAll={(employeeIds, ticked) =>
                    setTickOverrides(prev => {
                        const next = { ...prev };
                        employeeIds.forEach(id => {
                            next[id] = ticked;
                        });
                        return next;
                    })
                }
                onCtcChange={(employeeId, value) =>
                    setCtcOverrides(prev => {
                        const next = { ...prev };
                        // Leaving the field empty goes back to the rule's figure. A typed 0 is kept
                        // (shown as an error, and Preview stays blocked) — not swapped for ₹1 or
                        // the rule's figure behind the user's back.
                        if (value == null) delete next[employeeId];
                        else next[employeeId] = value;
                        return next;
                    })
                }
                reasonError={reasonError}
                canPreview={canPreview}
                previewHint={previewHint}
                previewing={previewing}
                onPreview={handlePreview}
            />
        );
    }

    return (
        <Content>
            <Flex vertical gap={16} className="p-6">
                <Flex justify="space-between" align="flex-start" gap={12} wrap="wrap">
                    <Flex vertical gap={4} style={{ maxWidth: 820 }}>
                        <Title level={4} style={{ margin: 0 }}>
                            Revise CTC
                        </Title>
                        {step === 'CHOOSE' && (
                            <Text className="text-sm" style={{ color: '#535862' }}>
                                {INTRO}
                            </Text>
                        )}
                    </Flex>
                    <ConfigProvider theme={{ token: { colorPrimary: '#FF4F4F', colorError: '#FF4F4F' } }}>
                        <Button danger onClick={backToEmployees}>
                            Back to Employees
                        </Button>
                    </ConfigProvider>
                </Flex>
                <ConfigProvider theme={{ token: { colorPrimary: '#FF4F4F', colorError: '#FF4F4F' } }}>
                    {body}
                </ConfigProvider>
            </Flex>
        </Content>
    );
}

export default ReviseCtc;
