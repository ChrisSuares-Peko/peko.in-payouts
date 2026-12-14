import {
    EditModeProps,
    VendorLedgerEntryDrawer,
    VendorLedgerEntryFormValues,
} from './VendorEntryDrawers';

type PartnerDebitNoteDrawerProps = EditModeProps & {
    open: boolean;
    gstRate?: number | null;
    title: string;
    initialValues: VendorLedgerEntryFormValues;
    isLoading?: boolean;
    onCancel: () => void;
    onSubmit: (values: VendorLedgerEntryFormValues) => void;
};

// The same form a vendor credit note uses: an amount, a date, the order it is against and
// why. Only the wording differs, because a debit note runs the other way.
export const PartnerDebitNoteDrawer = (props: PartnerDebitNoteDrawerProps) => (
    <VendorLedgerEntryDrawer {...props} documentLabel="Debit note document (optional)" />
);

export default PartnerDebitNoteDrawer;
