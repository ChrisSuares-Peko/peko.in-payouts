import React, { useState } from 'react';

import { Flex } from 'antd';

import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import BankCheckModal from './BankCheckModal';
import { useEployeeBankApi } from '../../../hooks/employeeProfileHooks/useEmployeeBankApi';
import { bankSchema } from '../../../schema/bankDetails/bankDetailsSchema';
import { BankCheckFormPayload } from '../../../types/employeeprofile/types';
import BankDetailsForm from '../forms/BankDetailsForm';

interface DeductionCompModalProps {
    open: boolean;
    employeeId: string;
    handleCancel: () => void;
    selectedRecordData?: any | null;
    reloadTable?: React.Dispatch<React.SetStateAction<boolean>>;
}

type BankFormValues = {
    accountName: string;
    accountNumber: string;
    bankName: string;
    ifscCode: string;
    isDefaultAccount: boolean;
};

const normalize = (value?: string | null) => (value ?? '').trim();

// The bank check is tied to the holder name, account number and IFSC: changing any of
// them needs a new check. Bank name and the default box save straight away.
const verifiedFieldsChanged = (saved: any, values: BankFormValues) =>
    normalize(saved?.accountName) !== normalize(values.accountName) ||
    normalize(saved?.accountNumber) !== normalize(values.accountNumber) ||
    normalize(saved?.ifscCode).toUpperCase() !== normalize(values.ifscCode).toUpperCase();

const BankDetailsModal = ({
    open,
    handleCancel,
    selectedRecordData,
    reloadTable,
    employeeId,
}: DeductionCompModalProps) => {
    // No close callback here: this modal decides when to close (only after a save).
    const { addBankDetailsAction, updateBankDetailsAction, isUpdating, isAdding } =
        useEployeeBankApi();
    // The form's values while the bank check pop-up is open; the form stays open behind it.
    const [pendingCheck, setPendingCheck] = useState<BankCheckFormPayload | null>(null);

    const finish = () => {
        setPendingCheck(null);
        handleCancel();
        if (reloadTable) reloadTable(p => !p);
    };

    // Saves without a bank check: a new account is stored as not verified; an edited one
    // keeps its verified status only when holder name, account number and IFSC are unchanged.
    const saveWithoutCheck = async (values: BankFormValues) => {
        const data = selectedRecordData
            ? await updateBankDetailsAction({ ...values, bankId: selectedRecordData.id })
            : await addBankDetailsAction({ ...values, employeeId });
        return !!data;
    };

    const handleFormSubmit = async (values: BankFormValues) => {
        const needsCheck = !selectedRecordData || verifiedFieldsChanged(selectedRecordData, values);
        if (!needsCheck) {
            if (await saveWithoutCheck(values)) finish();
            return;
        }
        setPendingCheck({
            ...values,
            employeeId,
            ...(selectedRecordData && { bankId: selectedRecordData.id }),
        });
    };

    return (
        <>
            <CustomModalWithForm
                modalTitle={selectedRecordData ? 'Edit Bank Details' : 'Add New Bank Details'}
                isLoading={selectedRecordData ? isUpdating : isAdding}
                open={open}
                validateOnChange
                handleCancel={handleCancel}
                handleFormSubmit={v => handleFormSubmit(v)}
                initialValues={{
                    accountName: selectedRecordData?.accountName || '',
                    accountNumber: selectedRecordData?.accountNumber || '',
                    bankName: selectedRecordData?.bankName || '',
                    ifscCode: selectedRecordData?.ifscCode || '',
                    isDefaultAccount: selectedRecordData?.isDefaultAccount || false,
                }}
                validationSchema={bankSchema}
            >
                <Flex vertical className="w-full">
                    <BankDetailsForm selectedRecordData={selectedRecordData} />
                </Flex>
            </CustomModalWithForm>

            {pendingCheck && (
                <BankCheckModal
                    open
                    mode="form"
                    formValues={pendingCheck}
                    onClose={() => setPendingCheck(null)}
                    onSaved={finish}
                    onSaveWithoutVerifying={() =>
                        saveWithoutCheck({
                            ...pendingCheck,
                            isDefaultAccount: !!pendingCheck.isDefaultAccount,
                        })
                    }
                />
            )}
        </>
    );
};

export default BankDetailsModal;
