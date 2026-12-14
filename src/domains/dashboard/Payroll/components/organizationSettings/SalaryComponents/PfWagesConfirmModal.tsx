import React from 'react';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

export type PfWagesConfirmation = {
    title: string;
    lines: string[];
};

interface PfWagesConfirmModalProps {
    confirmation: PfWagesConfirmation | null;
    isLoading: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

// Shown before a change to what counts as PF wages is saved (tick/untick, add a ticked
// earning, switch one off, change its rate, delete it). Title and the four lines come from
// the server — e.g. "Include HRA in PF wages?" / "HRA joins PF wages." / "PF is calculated
// on Basic + DA + HRA." / "CTC stays the same. …" / "Payslips already paid are not changed."
const PfWagesConfirmModal = ({ confirmation, isLoading, onCancel, onConfirm }: PfWagesConfirmModalProps) => (
    <ConfirmationModal
        isOpen={!!confirmation}
        title={confirmation?.title || ''}
        customBody={
            <ul className="list-disc pl-5 m-0 font-normal">
                {(confirmation?.lines || []).map(line => (
                    <li key={line} className="mb-1">
                        {line}
                    </li>
                ))}
            </ul>
        }
        okText="Confirm"
        isLoading={isLoading}
        handleCancel={onCancel}
        handleSubmit={onConfirm}
    />
);

export default PfWagesConfirmModal;
