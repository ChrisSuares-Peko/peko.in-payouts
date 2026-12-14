import React from 'react';

import { Flex } from 'antd';

import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import DeductionCompForm from './DeductionCompForm';
import { useCompanyComponentNames } from '../../../hooks/OrganizationSettings/useCompanyComponentNames';
import { useDeductionActions } from '../../../hooks/OrganizationSettings/useDeductionComponentApi';
import { buildDeductionCompFormSchema } from '../../../schema/organizationSettings';
import { companyComponentNameError } from '../../../utils/orgSettings/componentNameRules';

interface DeductionCompModalProps {
    open: boolean;
    handleCancel: () => void;
    selectedRecordData?: any | null;
    reloadTable?: React.Dispatch<React.SetStateAction<boolean>>;
    isEmployeeSpecific: boolean;
}

const DeductionCompModal = ({
    open,
    handleCancel,
    selectedRecordData,
    reloadTable,
    isEmployeeSpecific
}: DeductionCompModalProps) => {
    const { addDeductionAction, updateDeductionAction,isAdding,isUpdating,isGeneralAdding,isGeneralUpdating } = useDeductionActions(handleCancel);
    // A name already used by an earning or a deduction (or an alias of one) is refused here,
    // before the API is called.
    const { earnings, deductions } = useCompanyComponentNames();
    const nameConflict = (name?: string | null) =>
        companyComponentNameError({
            name,
            originalName: selectedRecordData?.deductionName,
            selfId: selectedRecordData?.id,
            earnings,
            deductions,
        });
    const modalLoading = React.useMemo(() => {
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
    ]);
    const handleFormSubmit = async (values: any) => {
        if(!values?.salaryDeductionType){
            values.salaryDeductionType = 'BASIC_SALARY';
        }
        // The pay engine always applies a company deduction every month — this field is no
        // longer editable here (the merged Salary Components tab dropped it), so every
        // record continues to be stored as Monthly.
        values.calculationBasis = 'MONTHLY';
        if (selectedRecordData) {
            await updateDeductionAction(values, selectedRecordData.id);
        } else {
            await addDeductionAction(values);
        }
        handleCancel();
        if (reloadTable) reloadTable(p => !p);
    };

    return (
        <CustomModalWithForm
            modalTitle={selectedRecordData ? 'Edit Deduction' : 'Add New Deduction'}
            isLoading={modalLoading}
            open={open}
            handleCancel={handleCancel}
            handleFormSubmit={v => handleFormSubmit(v)}
            initialValues={{
                deductionName: selectedRecordData?.deductionName || '',
                deductionType: selectedRecordData?.deductionType || '',
                calculationType: selectedRecordData?.calculationType || '',
                amountPercentage: selectedRecordData?.amountPercentage || '',
                status: selectedRecordData?.status || '',
                applicabilityCriteria: selectedRecordData?.applicabilityCriteria || '',
                isGlobal:true,
                salaryDeductionType:selectedRecordData?.salaryDeductionType || '',
            }}
            validationSchema={buildDeductionCompFormSchema(
                selectedRecordData?.deductionName,
                isEmployeeSpecific ? undefined : nameConflict
            )}
        >
            <Flex vertical className="w-full">
                <DeductionCompForm selectedRecordData={selectedRecordData} />
            </Flex>
        </CustomModalWithForm>
    );
};

export default DeductionCompModal;
