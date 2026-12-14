import { useState } from 'react';

import { Select } from 'antd';

import { CreditNoteStatus, EditableCreditNoteStatus } from '../../types/creditNote';
import { CREDIT_NOTE_STATUS_OPTIONS } from '../../utils/constants/creditNote';
import CancelDocumentModal from '../cancelledInvoices/CancelDocumentModal';

interface Props {
    creditNoteId: string;
    creditNoteNumber?: string;
    status: CreditNoteStatus;
    onChange: (creditNoteId: string, status: EditableCreditNoteStatus) => Promise<boolean>;
    // After the credit note is cancelled (refresh the list / the linked invoice).
    onCancelled?: () => void;
}

// Same hex pairs as CREDIT_NOTE_STATUS_CONFIG / the sibling Invoice Status tag, applied to the
// Select's own selector box so it reads as a colored pill rather than a plain form control.
const SELECT_STATUS_CLASSNAME: Record<CreditNoteStatus, string> = {
    PENDING: '[&_.ant-select-selector]:!bg-[#FFF7ED] [&_.ant-select-selector]:!text-[#F97316]',
    REFUNDED: '[&_.ant-select-selector]:!bg-[#ECFDF5] [&_.ant-select-selector]:!text-[#0D9488]',
    CANCELLED: '[&_.ant-select-selector]:!bg-bgLightGray [&_.ant-select-selector]:!text-textGray',
};

// Picking "Cancelled" opens the cancel dialog (reason + invoice recalculation) instead of
// changing the status directly. A cancelled credit note is final, so its pill is locked.
const CreditNoteStatusSelect = ({
    creditNoteId,
    creditNoteNumber,
    status,
    onChange,
    onCancelled,
}: Props) => {
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const isCancelled = status === 'CANCELLED';
    const options = CREDIT_NOTE_STATUS_OPTIONS.map(option =>
        option.value === 'CANCELLED' ? { ...option, disabled: status === 'REFUNDED' } : option
    );

    return (
        <>
            <Select
                size="small"
                value={status ?? 'PENDING'}
                options={options}
                disabled={isCancelled}
                onChange={(value: CreditNoteStatus) => {
                    if (value === 'CANCELLED') setIsCancelOpen(true);
                    else onChange(creditNoteId, value);
                }}
                popupMatchSelectWidth={false}
                className={`w-[112px] [&_.ant-select-selector]:!rounded-full [&_.ant-select-selector]:!border-0 [&_.ant-select-selector]:!px-3 [&_.ant-select-selector]:!font-medium ${SELECT_STATUS_CLASSNAME[status] ?? ''}`}
            />
            <CancelDocumentModal
                open={isCancelOpen}
                documentId={creditNoteId}
                documentNumber={creditNoteNumber}
                documentType="CREDIT_NOTE"
                onClose={() => setIsCancelOpen(false)}
                onCancelled={() => onCancelled?.()}
            />
        </>
    );
};

export default CreditNoteStatusSelect;
