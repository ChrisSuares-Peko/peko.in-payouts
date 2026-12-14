export interface DashboardProfile {
    name: string;
    designation: string;
    department: string;
    employeeId: string;
    avatar?: string;
    /** ISO date string of the current working day */
    today: string;
    isCheckedIn: boolean;
    isCheckedOut: boolean;
    /** Whether today's check-in was recorded as late (from the attendance status). */
    isLate: boolean;
    /** Minutes late, when the check-in was late. */
    lateMinutes?: number;
    /** ISO timestamp of today's check-in (drives the live shift timer). */
    checkInTime?: string;
    /** Today's total worked hours, available once checked out. */
    totalHours?: number;
    /** True once checked out AND worked enough of the scheduled shift (gates the "Shift Complete" message). */
    shiftComplete: boolean;
    /** Whether the corporate allows ESS check-in/out (gates the button). */
    checkInOutEnabled: boolean;
    /** Whether a check-in can be made now (false if today's already marked, e.g. half-day late arrival). */
    isCheckInAvailable: boolean;
    /** Optional reason shown when check-in isn't available. */
    checkInUnavailableReason?: string;
}

/** Generic three-bucket stat used by the attendance donut. */
export interface StatBreakdown {
    onTime: number;
    late: number;
    notPresent: number;
    total: number;
    /** e.g. "12% more than Wednesday" */
    comparison?: string;
}

export type DashboardAttendanceStatus =
    | 'Present'
    | 'Late'
    | 'Absent'
    | 'Leave'
    | 'Weekend'
    | 'Holiday';

export interface DashboardAttendanceRow {
    id: string;
    name: string;
    joinDate: string;
    checkout: string;
    hours: string;
    status: DashboardAttendanceStatus;
    /** Holiday title shown in place of the status when status is "Holiday". */
    holidayName?: string;
}

export interface Announcement {
    id: string;
    title: string;
    description: string;
    date: string;
}

export interface EmployeeDashboard {
    profile: DashboardProfile;
    attendance: StatBreakdown;
    attendanceRecords: DashboardAttendanceRow[];
    announcements: Announcement[];
}

export interface PayslipRow {
    id: string | null;
    year: number;
    month: number;
    payingDate?: string;
    paymentStatus?: string;
    totalPayable: number;
    salaryInformation?: {
        basicPay?: number;
        increamentAmount?: number;
        hraAmount?: number;
        daAmount?: number;
        other?: number;
        epfAmount?: number;
        esiAmount?: number;
        lwfAmount?: number;
        deductionAmount?: number;
        tdsAmount?: number;
    };
    totalIncentive?: number;
    totalBonus?: number;
    totalOvertime?: number;
    totalReimbursement?: number;
    leaveDeduction?: number;
    totalOtherDeduction?: number;
    nonWorkingDaysDeduction?: number;
    /** Days paid this month; Loss of Pay shows here, never as a deduction. */
    payDays?: {
        daysInMonth?: number;
        eligibleDays?: number;
        lopDays?: number;
        paidDays?: number;
    } | null;
    /** One-time recoveries applied this month, named by type with HR's note. */
    oneTimeDeductions?: { label: string; note?: string; amount: number }[];
    totalArrears?: number;
    /**
     * A Loss of Pay / joining / leaving / CTC-revision month, laid out as on the Salary Profile
     * and the payslip PDF: components at their full monthly rate, Gross salary, the lines taken
     * off (positive amounts, shown as negatives), one-offs, totalling grossEarnings. null for a
     * full month.
     */
    earningsLayout?: {
        components: { componentName: string; calculatedAmount: number }[];
        grossSalary: number;
        reductions: { label: string; amount: number }[];
        oneOffs: { componentName: string; calculatedAmount: number }[];
        grossEarnings: number;
        grossEarningsLabel: string;
    } | null;
}

export interface AvailableLeave {
    value: string;
    label: string;
    count: number | 'Available';
}

export type LeaveApiStatus = 'applied' | 'approved' | 'rejected' | 'cancelledByEmployee';

export interface LeaveDoc {
    id: string;
    start: string;
    end: string;
    typeOfLeave: { id: string; leaveType: string } | null;
    halfDaySelection?: 'FIRST_HALF' | 'SECOND_HALF';
    leaveCount: number;
    status: LeaveApiStatus;
    notes?: string;
}

// ESS → Leave → Overview
export type MaternityChild = 'FIRST' | 'SECOND' | 'THIRD_PLUS';

export type LeaveDisplayStatus =
    | 'PENDING'
    | 'UPDATE_REQUESTED'
    | 'APPROVED'
    | 'REJECTED'
    | 'WITHDRAWN'
    | 'CANCELLED';

export interface YearlyLeaveBalance {
    id: string;
    name: string;
    kind: 'YEARLY';
    countIn: 'WORKING' | 'CALENDAR';
    halfDayAllowed: boolean;
    notAvailable: boolean;
    available: number;
    total: number;
    credited: number;
    approved: number;
    waiting: number;
    carriedIn: number;
    opening: number;
    carryForwardLimit: number | null;
    cycle: { start: string; end: string };
}

export interface EventLeaveType {
    id: string;
    name: string;
    kind: 'EVENT';
    countIn: 'WORKING' | 'CALENDAR';
    halfDayAllowed: false;
    days: number;
    eventDays: number | null;
    eventDaysUnit: 'DAYS' | 'WEEKS';
    eventDateLabel: string;
    startWindowBefore: number | null;
    startWindowAfter: number | null;
    isMaternity: boolean;
    maternity: {
        firstChildDays: number;
        secondChildDays: number;
        thirdChildDays: number;
        weeksBefore: number;
        weeksAfter: number;
    } | null;
}

export interface LeaveOverview {
    leaveYear: { start: string; end: string; basis: 'COMPANY' | 'JOINING' };
    yearly: YearlyLeaveBalance[];
    events: EventLeaveType[];
    upcoming: {
        id: string;
        typeName: string;
        start: string;
        end: string;
        days: number;
        halfDaySelection: 'FIRST_HALF' | 'SECOND_HALF' | null;
        status: LeaveDisplayStatus;
        waitingFor: string | null;
    } | null;
    nextHoliday: { title: string; date: string; inDays: number } | null;
    employee: {
        onProbation: boolean;
        dateOfJoin: string | null;
        lastWorkingDay: string | null;
        gender: string | null;
    };
    lossOfPay: { rule: 'USED_UP' | 'ANY_TIME'; blockedMessage: string | null };
    negativeBalance: { on: boolean; maxDays: number | null };
    openRequests: number;
    compOffOn: boolean;
    // The Comp off card (and whether the Request comp off button shows: compOff.on).
    compOff?: CompOffCard;
}

export type LeaveActivityStatus =
    | LeaveDisplayStatus
    | 'DISPUTE_PENDING'
    | 'DEDUCTED'
    | 'CREDITED'
    | 'LAPSED'
    | 'ENCASHED'
    | 'ADJUSTED'
    | 'REVERSED'
    | 'EXPIRED';

export interface LeaveActivityItem {
    at: string;
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF' | 'CREDIT' | 'LEDGER' | 'DEDUCTION';
    id: string;
    leaveId: string | null;
    // The request the row opens in the drawer (none for HR-added leave, credits, deductions).
    requestId: string | null;
    typeName: string;
    what: string;
    comment: string | null;
    period: { start: string; end: string } | null;
    days: number;
    status: LeaveActivityStatus | null;
    waitingFor: string | null;
}

export interface LeavePreview {
    ok: boolean;
    message: string | null;
    typeName: string | null;
    days: number;
    countIn: 'WORKING' | 'CALENDAR' | null;
    workingDays: number | null;
    sandwichDays: number;
    calendarDays: number | null;
    available: number | null;
    waiting: number | null;
    total: number | null;
    after: number | null;
    negative: boolean;
    event: { entitlement: number; earliest: string | null; latest: string | null } | null;
    // The leave type's supporting-document rule for this request.
    document: { required: boolean; name: string | null; message: string } | null;
    approvers: { level: string; name: string }[];
}

/** A request's supporting document (its name; the file opens through the app). */
export interface LeaveDocumentRef {
    name: string;
    format: string;
}

// ESS → Leave → My requests
export type MyRequestsFilter = 'all' | 'progress' | 'approved' | 'closed';

export interface MyRequestRow {
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF';
    requestKind: 'LEAVE' | 'CANCEL' | 'CHANGE' | 'COMP_OFF';
    id: string;
    leaveId: string;
    typeName: string;
    isUnpaidLeave: boolean;
    start: string;
    end: string;
    days: number;
    halfDaySelection: 'FIRST_HALF' | 'SECOND_HALF' | null;
    status: LeaveDisplayStatus;
    waitingFor: string | null;
    openChange: 'CANCEL' | 'CHANGE' | null;
    createdAt: string;
}

export interface MyRequestsPage {
    records: MyRequestRow[];
    total: number;
    counts: Record<MyRequestsFilter, number>;
    page: number;
    limit: number;
}

export interface RequestTypeRef {
    id: string;
    name: string;
}

export interface RequestStep {
    level: string;
    levelLabel: string;
    approverType: 'PERSON' | 'HR';
    approver: string | null;
    name: string;
    state: 'WAITING' | 'UPCOMING' | 'APPROVED' | 'REJECTED' | 'UPDATE_REQUESTED' | 'SKIPPED';
    skipReason: string | null;
    skipText: string | null;
    decidedBy: string | null;
    decidedAt: string | null;
    comment: string | null;
}

export interface RequestHistoryEntry {
    action: string;
    at: string;
    by: string | null;
    byKind: string | null;
    level: string | null;
    comment: string | null;
}

export interface LeaveVersion {
    // The approved leave's id (a cancellation / change request's `leave`).
    id?: string;
    typeOfLeave: RequestTypeRef;
    start: string;
    end: string;
    days: number;
    halfDaySelection: 'FIRST_HALF' | 'SECOND_HALF' | null;
    isUnpaidLeave: boolean;
    eventDate?: string | null;
    maternityChild?: MaternityChild | null;
    document?: LeaveDocumentRef | null;
}

export interface LeaveRequestDetail {
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF';
    requestKind: 'LEAVE' | 'CANCEL' | 'CHANGE' | 'COMP_OFF';
    id: string;
    status: LeaveDisplayStatus;
    rawStatus: string;
    // Leave requests
    typeOfLeave?: RequestTypeRef;
    start?: string;
    end?: string;
    halfDaySelection?: 'FIRST_HALF' | 'SECOND_HALF' | null;
    isUnpaidLeave?: boolean;
    eventDate?: string | null;
    maternityChild?: MaternityChild | null;
    // Supporting document attached to the leave (opens through the app).
    document?: LeaveDocumentRef | null;
    ended?: boolean;
    legacy?: boolean;
    createdByHr?: boolean;
    updateRequest?: { by: string; comment: string | null; at: string | null } | null;
    openChangeRequest?: {
        id: string;
        kind: 'CANCEL' | 'CHANGE';
        waitingFor: { name: string } | null;
    } | null;
    // Cancellation / change requests
    leave?: LeaveVersion | null;
    change?: LeaveVersion | null;
    cancelFrom?: string | null;
    // CANCEL: the last day being cancelled (saved on the request; the leave's end moves once approved).
    cancelTo?: string | null;
    // Both
    days: number;
    reason: string | null;
    chain: RequestStep[];
    waitingFor: { name: string; levelLabel: string } | null;
    history: RequestHistoryEntry[];
    newRequestApprovers?: { level: string; name: string }[];
    createdAt: string;
    // Comp off claims: the day worked and what it earns.
    compOff?: CompOffClaimInfo | null;
    // Admin / HR on an approved comp off claim: can it be cancelled (none of it used yet)?
    hrCancel?: { allowed: boolean; problem: string | null } | null;
    // Approver view (My team): who asked, their balance, and whether this person can decide now.
    employee?: ApprovalEmployee | null;
    balance?: ApprovalBalance | null;
    canDecide?: boolean;
}

// ESS → Leave › comp off
export interface CompOffCard {
    on: boolean;
    show: boolean;
    typeId: string | null;
    expiryDays: number;
    available: number;
    waiting: number;
    earned: number;
    nextExpiry: { date: string; days: number } | null;
}

export interface CompOffClaimInfo {
    workedOn: string;
    dayKind: 'WEEKLY_OFF' | 'HOLIDAY';
    holidayName: string | null;
    hoursWorked: number;
    shiftHours: number;
    checkIn: string | null;
    checkOut: string | null;
    expiresOn: string;
}

/** One day of the Request comp off calendar (and the live check of a picked day). */
export interface CompOffDay {
    date: string;
    dayKind: 'WEEKLY_OFF' | 'HOLIDAY' | null;
    holidayName: string | null;
    worked: boolean;
    hours: number;
    shiftHours: number;
    days: number;
    claimable: boolean;
    pickable: boolean;
    claimed: boolean;
    reason: string | null;
    checkIn: string | null;
    checkOut: string | null;
}

export interface CompOffCalendar {
    month: string;
    today: string;
    settings: { on: boolean; expiryDays: number };
    days: CompOffDay[];
}

// ESS → My team
export interface ApprovalEmployee {
    id: string;
    name: string | null;
    employeeId: string | null;
    designation: string | null;
    profileImage: string | null;
}

/** The balance line an approver sees ("Annual: 7 available now · 5 after this"). */
export interface ApprovalBalance {
    text: string;
    typeName?: string;
    availableNow?: number;
    after?: number;
    shortBy?: number;
    short?: boolean;
    unpaid?: boolean;
    event?: boolean;
    givesBack?: number;
}

/**
 * A request waiting for this approver (inbox row); alsoOff and onCalendar only from the leave
 * calendar (onCalendar false = the person isn't on the grid, e.g. a skip level request).
 */
export type ApprovalRow = LeaveRequestDetail & {
    employee: ApprovalEmployee;
    alsoOff?: string[] | null;
    onCalendar?: boolean;
};

export interface MyTeamAccess {
    show: boolean;
    waiting: number;
    directReports: number;
}

export type DecisionAction = 'APPROVE' | 'REJECT' | 'UPDATE';

export interface DecisionResult {
    kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF';
    id: string;
    ok: boolean;
    outcome: string;
    message: string | null;
}

export interface TeamCalendarLeave {
    id: string;
    employee: { id: string; name: string };
    typeName: string;
    start: string;
    end: string;
    days: number;
    halfDay: 'FIRST_HALF' | 'SECOND_HALF' | 'HALF' | null;
    approved: boolean;
    waitingForMe: boolean;
}

export interface TeamCalendar {
    month: string;
    start: string;
    end: string;
    today: string;
    weeklyOffs: number[];
    holidays: { date: string; title: string }[];
    people: { id: string; name: string; designation: string | null; directReport: boolean }[];
    leaves: TeamCalendarLeave[];
    waiting: ApprovalRow[];
}

// ESS → Leave → Public holidays
export interface HolidayDay {
    id: string;
    date: string;
    title: string;
    category: string | null;
    weeklyOff: boolean;
}

export interface HolidayYear {
    year: number;
    today: string;
    holidays: HolidayDay[];
    total: number;
    onWorkingDays: number;
}

// ESS → Leave → Leave type details (View details on a yearly card)
export type LeaveLogShow = 'ALL' | 'LEAVE' | 'CREDIT' | 'DEDUCTION';
export type LeaveLogStatusFilter = 'ANY' | 'DONE' | 'IN_REQUEST' | 'REJECTED' | 'CLOSED';
export type CreditMethod = 'ALL_AT_ONCE' | 'MONTHLY' | 'DAILY';

export interface LeaveLogRow {
    id: string;
    at: string;
    group: Exclude<LeaveLogShow, 'ALL'>;
    entry: string;
    period: { start: string; end: string } | null;
    // DAY: shown as dates ("8 Dec – 9 Dec"); MONTH: as months ("Nov 2026", "Jan 2026 – Dec 2026").
    periodUnit: 'DAY' | 'MONTH';
    halfDay: 'FIRST_HALF' | 'SECOND_HALF' | 'HALF' | null;
    days: number;
    // false: rejected / withdrawn / cancelled leave — never took days.
    counted: boolean;
    status: LeaveActivityStatus;
    waitingFor: string | null;
    reason: string | null;
    requestId: string | null;
    // What the row opens in the drawer (comp off claims are COMP_OFF; default LEAVE).
    requestKind?: 'LEAVE' | 'COMP_OFF' | null;
    addedByHr: boolean;
}

export interface LeaveTypeDetails {
    type: {
        id: string;
        name: string;
        kind?: 'YEARLY' | 'COMP_OFF';
        countIn: 'WORKING' | 'CALENDAR';
        halfDayAllowed: boolean;
        notAvailable: boolean;
    };
    leaveYear: { start: string; end: string };
    cards: {
        available: number;
        total: number;
        approved: number;
        inRequest: number;
        carriedForward: number;
        carryForwardLimit: number | null;
        // Comp off: days that expired unused.
        expired?: number;
    };
    summary: {
        credited: number;
        entitlement: number;
        opening: number;
        creditMethod: CreditMethod;
        onProbation: boolean;
        probationCredit: CreditMethod | 'NONE' | null;
        nextCredit: { date: string; days: number; method: CreditMethod } | null;
        yearEnd: {
            rule: 'LAPSE' | 'ENCASH' | 'CARRY_FORWARD';
            carryForwardLimit: number | null;
            excess: 'LAPSE' | 'ENCASH';
            on: string;
        };
        attendanceDays: number;
        compOff?: {
            on: boolean;
            expiryDays: number;
            nextExpiry: { date: string; days: number } | null;
        };
    };
    range: { from: string; to: string; custom: boolean };
    creditsFrom: string | null;
    counts: Record<LeaveLogShow, number>;
    records: LeaveLogRow[];
    total: number;
    page: number;
    limit: number;
}

export interface LeaveTypeDetailsQuery {
    show: LeaveLogShow;
    status: LeaveLogStatusFilter;
    from: string | null;
    to: string | null;
    page: number;
}

export interface HolidayDoc {
    id: string;
    start: string;
    end: string;
    title: string;
    category: string;
}

export type DisputeStatus = 'requestedByEmployee' | 'approved' | 'rejected';

/** Where part of a day's deduction went: a leave type, or Loss of Pay once leave ran out. */
export interface DeductionCharge {
    leaveType: string;
    isLossOfPay: boolean;
    days: number;
}

export interface DeductionLogRecord {
    /** Attendance record id, or "virtual-YYYY-MM-DD" for an absent day with no record. */
    id: string;
    date: string;
    type: string;
    status: 'late' | 'absent' | 'half-day';
    lateMinutes?: number;
    checkIn?: string | null;
    checkOut?: string | null;
    /** Shift in force on this day (company default if none), e.g. "9:30 AM - 6:00 PM". */
    shift?: string | null;
    /** Days the day costs: 1 absent, 0.5 late or half day. */
    deduction: number;
    charges: DeductionCharge[];
    disputeRaised: boolean;
    disputeStatus?: DisputeStatus;
}

export type ReimbursementApiStatus =
    | 'requestedByEmployee'
    | 'approved'
    | 'rejected'
    | 'cancelledByEmployee';

export interface ReimbursementRecord {
    id: string;
    expenseDate: string;
    totalPay: number;
    expenseDetails?: string;
    transferMethod?: string;
    status: ReimbursementApiStatus;
    paymentStatus?: string;
    supportingDocs?: string;
}

export interface DocumentRequest {
    id: string;
    documentType: string;
    status: 'pending' | 'in-progress' | 'completed' | 'rejected';
}
