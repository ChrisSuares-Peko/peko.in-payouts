// Bonus & Incentives (Payroll › Salary Details): the six payment types and the rules for the
// optional Name. Same rules as the payroll service's utils/bonusIncentivePayment.js, which
// checks them again on save and on bulk upload.

export const PAYMENT_TYPE_OPTIONS = [
    { label: 'Bonus', value: 'BONUS' },
    { label: 'Joining/Referral Bonus', value: 'JOINING_REFERRAL_BONUS' },
    { label: 'Commission', value: 'COMMISSION' },
    { label: 'Leave Encashment', value: 'LEAVE_ENCASHMENT' },
    { label: 'Spot Award', value: 'SPOT_AWARD' },
    { label: 'Incentive', value: 'INCENTIVE' },
];

export const PAYMENT_TYPE_LABELS: Record<string, string> = Object.fromEntries(
    PAYMENT_TYPE_OPTIONS.map(t => [t.value, t.label])
);

export const PAYMENT_NAME_MAX = 50;
const PAYMENT_NAME_MIN = 2;
const PAYMENT_NAME_PATTERN = /^[A-Za-z0-9 &/().-]+$/;
const RESERVED_NAMES = ['pf', 'esi', 'tds', 'professional tax', 'lwf'];

export const normalisePaymentName = (name?: string | null) =>
    String(name ?? '')
        .trim()
        .replace(/\s+/g, ' ');

// null when valid (blank is valid: the Name is optional), else the message.
export const paymentNameError = (name?: string | null): string | null => {
    const value = normalisePaymentName(name);
    if (!value) return null;
    if (value.length < PAYMENT_NAME_MIN) return `Name must be at least ${PAYMENT_NAME_MIN} characters`;
    if (value.length > PAYMENT_NAME_MAX) return `Name cannot be more than ${PAYMENT_NAME_MAX} characters`;
    if (!PAYMENT_NAME_PATTERN.test(value)) return 'Name can only have letters, numbers, spaces and & / ( ) . -';
    if (RESERVED_NAMES.includes(value.toLowerCase())) {
        return 'PF, ESI, TDS, Professional Tax and LWF are calculated by payroll and cannot be used as a name';
    }
    return null;
};

// Amount (single form and bulk upload): more than 0, up to 2 decimals, at most this.
export const PAYMENT_AMOUNT_MAX = 999999999.99;
export const PAYMENT_AMOUNT_MAX_TEXT = '₹99,99,99,999.99';

const formatRupees = (value: number) =>
    `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// The single form's one-time question for an amount above the monthly gross, e.g.
// "₹10,00,000 bonus is 7.2 times this employee's monthly gross of ₹1,38,000. It is taxed
// this month. Continue?"
export const aboveGrossQuestion = (amount: number, typeLabel: string, monthlyGross: number) =>
    `${formatRupees(amount)} ${typeLabel.toLowerCase()} is ${(amount / monthlyGross).toFixed(1)} times this employee's monthly gross of ${formatRupees(monthlyGross)}. It is taxed this month. Continue?`;

export const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
export const monthLabel = (month: number, year: number) => `${MONTH_NAMES[month - 1]} ${year}`;

// The bulk upload's Month choices: the last 12 months and next month, newest first.
export const selectableUploadMonths = (now = new Date()) => {
    const options: { label: string; value: string; month: number; year: number }[] = [];
    for (let offset = 1; offset >= -12; offset -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
        const month = d.getMonth() + 1;
        const year = d.getFullYear();
        options.push({ label: monthLabel(month, year), value: `${year}-${month}`, month, year });
    }
    return options;
};

// The pop-up's file checks before upload (the server repeats them).
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const formatFileSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${bytes} bytes`;
};
export const uploadFileError = (file: File | null): string | null => {
    if (!file) return 'Please upload the filled template (.xlsx)';
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
        return `"${file.name}" is not an Excel file. Upload the template as .xlsx.`;
    }
    if (file.size > MAX_FILE_BYTES) return `"${file.name}" is ${formatFileSize(file.size)}. The limit is 10 MB.`;
    if (file.size === 0) return `"${file.name}" is empty.`;
    return null;
};
