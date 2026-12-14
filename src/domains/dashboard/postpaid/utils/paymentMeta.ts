import { StatusTone } from './applicationMeta';
import { fromPaise, toPaise } from './walletMeta';
import { BillDetail, PaymentMethod, PaymentStatus, SavedCard } from '../types';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
    autopay: 'Autopay',
    card: 'Card',
    bankTransfer: 'Bank transfer',
};

export const paymentStatusMeta = (payment: {
    method: PaymentMethod;
    status: PaymentStatus;
}): { tone: StatusTone; label: string } => {
    const bank = payment.method === 'bankTransfer';
    switch (payment.status) {
        case 'success':
            return { tone: 'success', label: bank ? 'Received' : 'Charged' };
        case 'failed':
            return { tone: 'warning', label: bank ? 'Not accepted' : 'Charge failed' };
        case 'refunded':
            return { tone: 'neutral', label: 'Refunded' };
        default:
            return { tone: 'info', label: bank ? 'Awaiting verification' : 'Charge in progress' };
    }
};

export const cardLabel = (card: SavedCard | Pick<SavedCard, 'cardBrand' | 'last4'> | null) => {
    if (!card) return null;
    const brand = card.cardBrand
        ? card.cardBrand.charAt(0).toUpperCase() + card.cardBrand.slice(1).toLowerCase()
        : 'Card';
    return card.last4 ? `${brand} •• ${card.last4}` : `${brand} mandate`;
};

export const PROOF_RULES = { accept: ['.pdf', '.jpg', '.jpeg', '.png'], maxSizeMb: 5 };

export const REFERENCE_PATTERN = /^[A-Z0-9]{12,22}$/;

export const normalizeReference = (value: unknown) =>
    String(value ?? '')
        .replace(/[\s-]/g, '')
        .toUpperCase();

export const PROOF_REQUIRED_FROM = 50000;

export const SENDER_RULES =
    'Transfer from your company’s own business bank account, in the company’s legal name. Transfers from personal accounts are returned. Transfers made on weekends or bank holidays reflect on the next banking day.';

export const VERIFICATION_TIME = 'one business day';

type PayableBill = Pick<BillDetail, 'amountDue' | 'pendingAmount' | 'totalDue' | 'issued'> &
    Partial<Pick<BillDetail, 'creditBalance'>>;

const grossPaise = (bill: PayableBill) =>
    toPaise(bill.totalDue) > 0 ? toPaise(bill.totalDue) : toPaise(bill.amountDue);

const creditPaise = (bill: PayableBill) => toPaise(bill.creditBalance ?? 0);

export const amountToPay = (bill: PayableBill) =>
    fromPaise(Math.max(0, grossPaise(bill) - creditPaise(bill)));

export const creditLeftOver = (bill: PayableBill) =>
    fromPaise(Math.max(0, creditPaise(bill) - grossPaise(bill)));

export const otherBillsDue = (bill: PayableBill) =>
    fromPaise(
        Math.min(
            Math.max(0, toPaise(bill.totalDue) - (bill.issued ? toPaise(bill.amountDue) : 0)),
            toPaise(amountToPay(bill))
        )
    );

export const remainingDue = (bill: PayableBill) =>
    fromPaise(Math.max(0, toPaise(amountToPay(bill)) - toPaise(bill.pendingAmount)));
