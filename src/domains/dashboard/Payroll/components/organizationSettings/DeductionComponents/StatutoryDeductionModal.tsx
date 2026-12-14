import React, { useState } from 'react';

import { Flex, Form, Typography } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import { StatutoryDeductionsStatus } from '../../../types/complianceSettings/complianceSettingsType';
import { deductionCompStatus } from '../../../utils/orgSettings/data';
import {
    isSwitchKey,
    StatutoryDeductionRow,
    statusChangeConfirmation,
} from '../../../utils/orgSettings/statutoryDeductionRows';

interface StatutoryDeductionModalProps {
    open: boolean;
    row: StatutoryDeductionRow;
    statutoryStatus?: StatutoryDeductionsStatus;
    updating: boolean;
    handleCancel: () => void;
    // Resolves true when the change was saved.
    onConfirmStatus: (isApplicable: boolean) => Promise<boolean>;
}

// EPF can't be switched off at 20 or more active employees (Section 1(3), EPF Act) — the
// same rule and wording as Compliance Settings > EPF, which this row shares its status with.
const epfLockMessage = (status?: StatutoryDeductionsStatus) => {
    const epf = status?.items.epf;
    if (!epf || epf.canDisable) return null;
    return `EPF is mandatory under Section 1(3) of the EPF Act once an establishment has ${epf.mandatoryThreshold} or more employees. You have ${epf.activeEmployeeCount} active employees, so it can't be turned off.`;
};

const StatutoryDeductionFields = ({ lockMessage }: { lockMessage: string | null }) => {
    const { values } = useFormikContext<any>();
    return (
        <Form layout="vertical">
            <TextInput name="deductionName" type="text" label="Deduction Name" isRequired isDisabled />
            <SelectInput
                name="status"
                options={deductionCompStatus || []}
                placeholder="Select status"
                label="Status"
                isRequired
            />
            {lockMessage && values.status === 'INACTIVE' && (
                <Typography.Text className="text-xs" style={{ color: '#B42318' }}>
                    {lockMessage}
                </Typography.Text>
            )}
        </Form>
    );
};

// Edit for a statutory row: the usual deduction drawer reduced to a locked name and a
// company-wide Status. A changed status is confirmed first; an unchanged one just closes.
const StatutoryDeductionModal = ({
    open,
    row,
    statutoryStatus,
    updating,
    handleCancel,
    onConfirmStatus,
}: StatutoryDeductionModalProps) => {
    const [pendingStatus, setPendingStatus] = useState<'ACTIVE' | 'INACTIVE' | null>(null);
    const lockMessage = row.statutoryKey === 'epf' ? epfLockMessage(statutoryStatus) : null;

    const handleSubmit = (values: { status: 'ACTIVE' | 'INACTIVE' }) => {
        if (!isSwitchKey(row.statutoryKey) || values.status === row.status) {
            handleCancel();
            return;
        }
        // Refused with the Section 1(3) message shown under Status; the drawer stays open.
        if (values.status === 'INACTIVE' && lockMessage) return;
        setPendingStatus(values.status);
    };

    const handleConfirm = async () => {
        if (!pendingStatus) return;
        const saved = await onConfirmStatus(pendingStatus === 'ACTIVE');
        setPendingStatus(null);
        if (saved) handleCancel();
    };

    const confirmation = pendingStatus
        ? statusChangeConfirmation(row.label, pendingStatus === 'ACTIVE', statutoryStatus?.affectedPeriods)
        : null;

    return (
        <>
            <CustomModalWithForm
                modalTitle="Edit Deduction"
                open={open}
                handleCancel={handleCancel}
                handleFormSubmit={values => handleSubmit(values)}
                initialValues={{ deductionName: row.deductionName, status: row.status }}
                isLoading={updating}
            >
                <Flex vertical className="w-full">
                    <StatutoryDeductionFields lockMessage={lockMessage} />
                </Flex>
            </CustomModalWithForm>
            <ConfirmationModal
                isOpen={!!confirmation}
                handleCancel={() => setPendingStatus(null)}
                title={confirmation?.title || ''}
                description={confirmation?.description}
                handleSubmit={handleConfirm}
                isLoading={updating}
            />
        </>
    );
};

export default StatutoryDeductionModal;
