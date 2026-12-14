import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

interface RestoreInvoiceModalProps {
    open: boolean;
    invoiceNumber?: string;
    isRestoring: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

const RestoreInvoiceModal = ({
    open,
    invoiceNumber,
    isRestoring,
    onClose,
    onConfirm,
}: RestoreInvoiceModalProps) => (
    <ConfirmationModal
        isOpen={open}
        handleCancel={onClose}
        handleSubmit={onConfirm}
        title={`Restore ${invoiceNumber ?? 'this invoice'}?`}
        description="It will move back to All Invoices as Pending (or Overdue if its due date has passed). Its cancelled credit notes stay cancelled."
        okText="Restore"
        isLoading={isRestoring}
    />
);

export default RestoreInvoiceModal;
