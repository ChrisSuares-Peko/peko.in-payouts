import React from 'react';

import { Flex } from 'antd';
import dayjs from 'dayjs';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import PfWagesConfirmModal, { PfWagesConfirmation } from './PfWagesConfirmModal';
import SalaryCompForm from './SalaryCompForm';
import { BasicRuleImpact, getBasicRuleImpactApi } from '../../../api/organizationSettings/index';
import { useCompanyComponentNames } from '../../../hooks/OrganizationSettings/useCompanyComponentNames';
import { useSalaryCompActions } from '../../../hooks/OrganizationSettings/useSalaryComponentApi';
import {
    buildCompanySalaryCompFormSchema,
    salaryCompFormSchema,
} from '../../../schema/organizationSettings';
import { resetState } from '../../../slices/orgSettings';
import {
    sameCompanyBasicRule,
    toCompanyBasicRule,
} from '../../../utils/ctcCalculator/companyBasicRule';
import { companyComponentNameError } from '../../../utils/orgSettings/componentNameRules';

// The confirmation for a company Basic rule change, from its impact preview.
const BasicRuleChangeSummary = ({ impact }: { impact: BasicRuleImpact }) => {
    const payrollMonth = dayjs()
        .year(impact.effectiveYear!)
        .month(impact.effectiveMonth! - 1)
        .format('MMMM YYYY');
    const notChecked = impact.failed?.length || 0;
    // No take-home count: it covered only the employees on the company rule, so "1 of the 3"
    // read as an error in a company of five.
    return (
        <ul className="list-disc pl-5 font-normal flex flex-col gap-1">
            <li>
                The Basic, HRA and PF split changes for all employees from the next payroll (
                {payrollMonth}).
            </li>
            <li>CTC stays the same.</li>
            <li>Payslips already paid are not changed.</li>
            {notChecked > 0 && (
                <li>
                    {notChecked} employee{notChecked > 1 ? 's' : ''} couldn&apos;t be checked and
                    will stay on their current split.
                </li>
            )}
        </ul>
    );
};

interface SalaryCompModalProps {
    open: boolean;
    handleCancel: () => void;
    selectedRecordData?: any | null;
    reloadTable?: React.Dispatch<React.SetStateAction<boolean>>;
    isEmployeeSpecific: boolean;
}

const SalaryCompModal = ({
    open,
    handleCancel,
    selectedRecordData,
    reloadTable,
    isEmployeeSpecific,
}: SalaryCompModalProps) => {
    const dispatch = useAppDispatch();
    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const [basicRuleChange, setBasicRuleChange] = React.useState<{
        impact: BasicRuleImpact;
        values: any;
    } | null>(null);
    const [checkingImpact, setCheckingImpact] = React.useState(false);
    const {
        addSalaryCompAction,
        updateSalaryCompAction,
        addEmployeeSalaryCompAction,
        updateEmployeeSalaryCompAction,
        previewPfWagesChangeAction,
        isAdding,
        isUpdating,
        isGeneralAdding,
        isGeneralUpdating,
    } = useSalaryCompActions(handleCancel);

    // A change that moves PF wages ("Counts as PF wages") waits here for HR's confirmation.
    const [pfConfirmation, setPfConfirmation] = React.useState<
        (PfWagesConfirmation & { values: any }) | null
    >(null);
    const [isCheckingPfWages, setIsCheckingPfWages] = React.useState(false);

    React.useEffect(() => {
        dispatch(resetState());
    }, [dispatch]);

    // A name already used by an earning or a deduction (or an alias of one) is refused here,
    // before the API is called.
    const { earnings, deductions } = useCompanyComponentNames();
    const nameConflict = (name?: string | null) =>
        companyComponentNameError({
            name,
            originalName: selectedRecordData?.componentName,
            selfId: selectedRecordData?.id,
            earnings,
            deductions,
        });

    const modalLoading = React.useMemo(() => {
        if (isCheckingPfWages) return true;
        if (selectedRecordData) {
            // UPDATE
            return isEmployeeSpecific ? isUpdating : isGeneralUpdating;
        }

        // ADD
        return isEmployeeSpecific ? isAdding : isGeneralAdding;
    }, [
        selectedRecordData,
        isEmployeeSpecific,
        isAdding,
        isUpdating,
        isGeneralAdding,
        isGeneralUpdating,
        isCheckingPfWages,
    ]);

    const saveCompanyComponent = async (values: any) => {
        await updateSalaryCompAction(values, selectedRecordData.id);
        handleCancel();
        if (reloadTable) reloadTable(p => !p);
    };

    // A change to the company's Basic rule is confirmed first, from what it would do.
    const isCompanyBasic =
        !!selectedRecordData &&
        !isEmployeeSpecific &&
        selectedRecordData.componentName === 'Basic Salary';
    const confirmBasicRuleChange = async (values: any) => {
        const proposedRule = toCompanyBasicRule(values);
        if (sameCompanyBasicRule(toCompanyBasicRule(selectedRecordData), proposedRule))
            return false;

        setCheckingImpact(true);
        const impact = await getBasicRuleImpactApi({
            userId,
            userType: role,
            id: selectedRecordData.id,
            calculationType: proposedRule.calculationType,
            calculationBasis: proposedRule.calculationBasis,
            amountPercentage: proposedRule.amountPercentage,
        });
        setCheckingImpact(false);
        if (!impact) return true;
        if (!impact.changed) return false;
        if (impact.overBudgetMessage) {
            dispatch(showToast({ description: impact.overBudgetMessage, variant: 'error' }));
            return true;
        }
        setBasicRuleChange({ impact, values });
        return true;
    };

    // Company earning (other than Basic): saved with the PF wages confirmation flag once HR
    // has confirmed. The modal stays open when the save is refused (e.g. "doesn't fit the
    // CTC of multiple employees" — shown as a toast by the API client), so HR can lower
    // the amount.
    const saveOrgEarning = async (values: any, confirmPfWagesChange: boolean) => {
        const payload = confirmPfWagesChange ? { ...values, confirmPfWagesChange: true } : values;
        const data = selectedRecordData
            ? await updateSalaryCompAction(payload, selectedRecordData.id)
            : await addSalaryCompAction(payload);
        setPfConfirmation(null);
        if (data && reloadTable) reloadTable(p => !p);
    };

    const handleFormSubmit = async (values: any) => {
        if (isEmployeeSpecific) {
            if (selectedRecordData) {
                await updateEmployeeSalaryCompAction(
                    values,
                    selectedRecordData.id,
                    selectedRecordData.isGlobal
                );
            } else {
                await addEmployeeSalaryCompAction(values);
            }
            handleCancel();
            if (reloadTable) reloadTable(p => !p);
            return;
        }

        // Basic Salary always counts as PF wages — its rule change has its own confirmation.
        if (isCompanyBasic) {
            if (await confirmBasicRuleChange(values)) return;
            await saveCompanyComponent(values);
            return;
        }

        setIsCheckingPfWages(true);
        const preview = await previewPfWagesChangeAction(
            selectedRecordData ? 'EDIT' : 'CREATE',
            values,
            selectedRecordData?.id
        );
        setIsCheckingPfWages(false);
        if (!preview) return;
        if (preview.requiresConfirmation) {
            setPfConfirmation({ title: preview.title || '', lines: preview.lines || [], values });
            return;
        }
        await saveOrgEarning(values, false);
    };

    const isBasicSalary = selectedRecordData?.componentName === 'Basic Salary';

    return (
        <>
            <CustomModalWithForm
                modalTitle={selectedRecordData ? 'Edit Component' : 'Add New Component'}
                isLoading={modalLoading || checkingImpact}
                open={open}
                handleCancel={handleCancel}
                handleFormSubmit={v => handleFormSubmit(v)}
                reinitialise
                initialValues={{
                    componentName: selectedRecordData?.componentName || '',
                    calculationType: selectedRecordData?.calculationType || '',
                    amountPercentage: selectedRecordData?.amountPercentage ?? '',
                    calculationBasis: selectedRecordData?.calculationBasis || '',
                    calculationBasedOn: selectedRecordData?.calculationBasedOn || '',
                    status: selectedRecordData?.status || '',
                    countsAsPfWages: isBasicSalary || selectedRecordData?.countsAsPfWages === true,
                }}
                validationSchema={
                    isEmployeeSpecific
                        ? salaryCompFormSchema
                        : buildCompanySalaryCompFormSchema(
                              selectedRecordData?.componentName,
                              nameConflict
                          )
                }
            >
                <Flex vertical className=" w-full">
                    <SalaryCompForm
                        selectedRecordData={selectedRecordData}
                        showPfWages={!isEmployeeSpecific}
                    />
                </Flex>
                {basicRuleChange && (
                    <ConfirmationModal
                        isOpen
                        title={`Are you sure you want to change Basic to ${basicRuleChange.impact.ruleLabel}?`}
                        customBody={<BasicRuleChangeSummary impact={basicRuleChange.impact} />}
                        handleCancel={() => setBasicRuleChange(null)}
                        handleSubmit={() => saveCompanyComponent(basicRuleChange.values)}
                        isLoading={isGeneralUpdating}
                    />
                )}
            </CustomModalWithForm>
            <PfWagesConfirmModal
                confirmation={pfConfirmation}
                isLoading={selectedRecordData ? isGeneralUpdating : isGeneralAdding}
                onCancel={() => setPfConfirmation(null)}
                onConfirm={() => pfConfirmation && saveOrgEarning(pfConfirmation.values, true)}
            />
        </>
    );
};

export default SalaryCompModal;
