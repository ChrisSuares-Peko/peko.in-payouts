import usePostpaidBill from '../../hooks/usePostpaidBill';
import useSubmitPayment from '../../hooks/useSubmitPayment';
import PayBillModal from '../bill/PayBillModal';

type BillPayProps = { billMonth: string; onClose: () => void };

const BillPay = ({ billMonth, onClose }: BillPayProps) => {
    const { bill } = usePostpaidBill(billMonth);
    const { submit, isSubmitting } = useSubmitPayment();
    if (!bill) return null;
    return (
        <PayBillModal open bill={bill} isBusy={isSubmitting} onCancel={onClose} onSubmit={submit} />
    );
};

type SummaryPayModalProps = { billMonth: string | null; onClose: () => void };

const SummaryPayModal = ({ billMonth, onClose }: SummaryPayModalProps) =>
    billMonth ? <BillPay key={billMonth} billMonth={billMonth} onClose={onClose} /> : null;

export default SummaryPayModal;
