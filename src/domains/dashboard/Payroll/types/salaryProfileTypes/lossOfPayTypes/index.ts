export type AbsenceDayKind = 'absent' | 'late' | 'half-day';

/** Where one late/absent day went: a leave type, or Loss of Pay once leave ran out. */
export interface AbsenceAllocation {
    leaveComponent?: string;
    leaveType?: string;
    lossOfPay?: boolean;
    days: number;
}

export interface AbsenceLedgerDay {
    /** YYYY-MM-DD */
    date: string;
    kind: AbsenceDayKind;
    /** What the day costs: 1 absent, 0.5 half day or late. */
    units: number;
    attendanceId: string | null;
    allocations: AbsenceAllocation[];
}

/** The month's absence ledger (ESS Settings › "Absent and late days") for one employee. */
export interface AbsenceLedger {
    absentDays: number;
    lateDays: number;
    halfDays: number;
    chargedDays: number;
    leave: { leaveComponent: string; leaveType: string; days: number }[];
    lossOfPayDays: number;
    days: AbsenceLedgerDay[];
}

export interface LossOfPaySheetRow {
    employeeId: string;
    salaryId: string;
    employeeName: string | null;
    employeeCode: string | null;
    department: string | null;
    /** Calendar or company working days, per the Payroll Cycle setting. */
    daysInMonth: number;
    /** Days on payroll this month — fewer than daysInMonth for a joiner or leaver. */
    eligibleDays: number;
    grossBeforeLop: number;
    perDayRate: number;
    days: number;
    amount: number;
    isAmountOverridden: boolean;
    /** HR has saved this month for the employee. */
    isSaved: boolean;
    /** Days are the ledger's own Loss of Pay (never saved, or saved without typing over). */
    fromAttendance: boolean;
    /** The ledger's Loss of Pay days — what "Use attendance" puts back. */
    attendanceLopDays: number;
    /** Live for an open month; as saved for a paid one (null if paid before the ledger). */
    ledger: AbsenceLedger | null;
    paymentStatus: string;
    /** Already paid (or being paid) — read-only. */
    isLocked: boolean;
}

export interface LossOfPaySheet {
    month: number;
    year: number;
    /** What daysInMonth counts, per the Payroll Cycle setting. */
    daysBasis?: 'CALENDAR_DAYS' | 'WORKING_DAYS';
    /** The month's days under the Payroll Cycle basis — every row's per-day divisor. */
    daysInMonth: number;
    isMonthPaid: boolean;
    employeesWithLop: number;
    rows: LossOfPaySheetRow[];
    updatedCount?: number;
}

export interface LossOfPayEntry {
    employeeId: string;
    days: number;
    amount: number;
    isAmountOverridden: boolean;
}

export interface LossOfPayRequestBase {
    userType: string;
    userId: string | number;
    month: number;
    year: number;
}

export interface SaveLossOfPayPayload extends LossOfPayRequestBase {
    entries: LossOfPayEntry[];
}
