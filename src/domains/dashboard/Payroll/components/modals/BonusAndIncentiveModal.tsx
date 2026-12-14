import React, { useState } from 'react';

import { Form } from 'antd';
import dayjs from 'dayjs';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import { useAppSelector } from '@src/hooks/store';

import { getEmployeeMonthlyGross } from '../../api/bonusIncentiveUpload';
import { useGetEmployee } from '../../hooks/dashboardHooks/useGetEmployeeApi';
import useBonusCreate from '../../hooks/employeeSalaryHooks/bonusHooks/useAddBonusApi';
import { useUpdateBonus } from '../../hooks/employeeSalaryHooks/bonusHooks/useUpdateBonusApi';
import useIncentivesCreate from '../../hooks/employeeSalaryHooks/incentivesHooks/useAddIncentiveApi';
import { useUpdateIncentive } from '../../hooks/employeeSalaryHooks/incentivesHooks/useUpdateIncentiveApi';
import { payrollBonusAndIncentiveSchema } from '../../schema/EmployeeSalary';
import { bonusTable } from '../../types/salaryProfileTypes/bonustypes';
import { incentiveTable } from '../../types/salaryProfileTypes/incentiveTypes';
import {
    aboveGrossQuestion,
    normalisePaymentName,
    PAYMENT_NAME_MAX,
    PAYMENT_TYPE_LABELS,
    PAYMENT_TYPE_OPTIONS,
} from '../../utils/bonusIncentive';

// The Bonus & Incentives consolidation: one Type dropdown selecting either a Bonus
// sub-category (persisted with a `type` field on the Bonus entity) or "Incentive"
// (persisted on the separate Incentives entity, which has no such categorization) —
// merging the FORM/UI, not the backend entities, to avoid a data migration.
// Every type has an optional Name ("Travel Allowance") that the salary profile, payslip and
// TDS working show in place of the type; it replaced the incentive's Details box.
const TYPE_OPTIONS = PAYMENT_TYPE_OPTIONS;

type ExtraBenefitRecord = (bonusTable & { entityType: 'BONUS'; type?: string }) | (incentiveTable & { entityType: 'INCENTIVE' });

interface BonusAndIncentiveModalProps {
    open: boolean;
    handleCancel: () => void;
    selectedRecordData?: ExtraBenefitRecord | null;
    reloadTable?: React.Dispatch<React.SetStateAction<boolean>>;
    employeeIdFromProfile?: string;
    year: number;
    month: number;
}

const BonusAndIncentiveModal = ({
    open,
    handleCancel,
    selectedRecordData,
    reloadTable,
    employeeIdFromProfile,
    year,
    month,
}: BonusAndIncentiveModalProps) => {
    // Opened from Salary Details (no employee yet): only the employees of the month in view.
    const { data, generateEmployeesDropdown } = useGetEmployee(
        employeeIdFromProfile ? undefined : month,
        employeeIdFromProfile ? undefined : year
    );
    const { handleBonusCreation, isAdding: isAddingBonus } = useBonusCreate(handleCancel);
    const { updateBonusById, isUpdating: isUpdatingBonus } = useUpdateBonus(handleCancel);
    const { handleIncentivesCreation, isAdding: isAddingIncentive } = useIncentivesCreate();
    const { updateIncentiveId, isUpdating: isUpdatingIncentive } = useUpdateIncentive();

    const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month');
    const minDate = dayjs().subtract(1, 'month').set('day', 0);

    const isEditingIncentive = selectedRecordData?.entityType === 'INCENTIVE';
    const isEditingBonus = selectedRecordData?.entityType === 'BONUS';

    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    // Above the employee's monthly gross the form asks once before saving.
    const [pendingValues, setPendingValues] = useState<any | null>(null);
    const [aboveGrossText, setAboveGrossText] = useState('');
    const [isCheckingGross, setIsCheckingGross] = useState(false);

    const save = async (values: any) => {
        const name = normalisePaymentName(values.name);
        let saved: unknown;
        if (values.type === 'INCENTIVE') {
            const payload = { employeeId: values.employeeId, incentiveDate: values.incentiveDate, amount: values.amount, name };
            saved = isEditingIncentive
                ? await updateIncentiveId({ id: selectedRecordData.id, ...payload } as any)
                : await handleIncentivesCreation(payload as any);
        } else {
            const payload = { employeeId: values.employeeId, bonusDate: values.bonusDate, bonusAmount: values.bonusAmount, type: values.type, name };
            saved = isEditingBonus
                ? await updateBonusById(payload as any, selectedRecordData.id)
                : await handleBonusCreation(payload as any);
        }
        // A refused save (its message is already shown) keeps the form open.
        if (!saved) return;
        handleCancel();
        if (reloadTable) reloadTable(p => !p);
    };

    const handleFormSubmit = async (values: any) => {
        const isIncentiveType = values.type === 'INCENTIVE';
        const amount = Number(isIncentiveType ? values.amount : values.bonusAmount);
        const date = dayjs(isIncentiveType ? values.incentiveDate : values.bonusDate);
        if (values.employeeId && date.isValid() && amount > 0) {
            setIsCheckingGross(true);
            const monthlyGross = await getEmployeeMonthlyGross({
                userId,
                userType: role,
                employeeId: values.employeeId,
                month: date.month() + 1,
                year: date.year(),
            });
            setIsCheckingGross(false);
            if (monthlyGross > 0 && amount > monthlyGross) {
                setAboveGrossText(aboveGrossQuestion(amount, PAYMENT_TYPE_LABELS[values.type] || 'Bonus', monthlyGross));
                setPendingValues(values);
                return;
            }
        }
        await save(values);
    };

    let isLoading = isAddingBonus || isAddingIncentive || isCheckingGross;
    if (isEditingIncentive) {
        isLoading = isUpdatingIncentive;
    } else if (isEditingBonus) {
        isLoading = isUpdatingBonus;
    }

    return (
        <>
        <CustomModalWithForm
            modalTitle={selectedRecordData ? 'Edit Bonus / Incentive' : 'Add Bonus / Incentive'}
            open={open}
            isLoading={isLoading}
            handleCancel={handleCancel}
            handleFormSubmit={v => handleFormSubmit(v)}
            initialValues={{
                employeeId: employeeIdFromProfile || '',
                type: isEditingIncentive ? 'INCENTIVE' : selectedRecordData?.type || (isEditingBonus ? 'BONUS' : ''),
                bonusDate: isEditingBonus ? selectedRecordData?.effectiveMonth : '',
                bonusAmount: isEditingBonus ? selectedRecordData?.bonusAmount : '',
                incentiveDate: isEditingIncentive ? selectedRecordData?.effectiveMonth : '',
                amount: isEditingIncentive ? selectedRecordData?.incentiveAmount : '',
                name: selectedRecordData?.name || '',
                id: selectedRecordData?.id,
            }}
            validationSchema={payrollBonusAndIncentiveSchema}
            reinitialise
        >
            {({ values, setFieldValue }) => {
                const isIncentive = values.type === 'INCENTIVE';
                return (
                    <Form layout="vertical">
                        {!selectedRecordData && !employeeIdFromProfile && (
                            <SelectInput
                                name="employeeId"
                                options={generateEmployeesDropdown(data) || []}
                                placeholder="Select employee"
                                label="Employee name"
                                isRequired
                            />
                        )}

                        <SelectInput
                            name="type"
                            options={TYPE_OPTIONS}
                            placeholder="Select type"
                            label="Type"
                            isRequired
                            isDisabled={!!selectedRecordData}
                            handleChange={(value: string) => setFieldValue('type', value)}
                        />

                        {isIncentive ? (
                            <>
                                <DatePickerInput
                                    name="incentiveDate"
                                    label="Effective Month"
                                    placeholder="Select effective month"
                                    classes="w-full"
                                    needConfirm={false}
                                    isRequired
                                    minDate={minDate}
                                    maxDate={endOfMonth}
                                />
                                <TextInput
                                    name="amount"
                                    type="text"
                                    label="Incentives Amount"
                                    placeholder="Enter incentives amount"
                                    isRequired
                                    allowTwoDecimalsOnly
                                    maxLength={12}
                                />
                            </>
                        ) : (
                            <>
                                <DatePickerInput
                                    label="Effective Month"
                                    placeholder="Select effective month"
                                    isRequired
                                    name="bonusDate"
                                    classes="w-full"
                                    needConfirm={false}
                                    minDate={minDate}
                                    maxDate={endOfMonth}
                                />
                                <TextInput
                                    name="bonusAmount"
                                    type="text"
                                    label="Amount"
                                    placeholder="Enter amount"
                                    isRequired
                                    allowTwoDecimalsOnly
                                    maxLength={12}
                                />
                            </>
                        )}

                        <TextInput
                            name="name"
                            type="text"
                            label="Name"
                            placeholder="For example, Travel Allowance"
                            // A little room past the limit so "too long" shows its message.
                            maxLength={PAYMENT_NAME_MAX + 10}
                        />
                    </Form>
                );
            }}
        </CustomModalWithForm>
        <ConfirmationModal
            isOpen={!!pendingValues}
            handleCancel={() => setPendingValues(null)}
            title={aboveGrossText}
            isLoading={isAddingBonus || isAddingIncentive || isUpdatingBonus || isUpdatingIncentive}
            handleSubmit={async () => {
                const values = pendingValues;
                setPendingValues(null);
                if (values) await save(values);
            }}
        />
        </>
    );
};

export default BonusAndIncentiveModal;
