import { DisputeStatus } from '../types';

export const formatHours = (totalHours?: number): string | null => {
    if (!totalHours || totalHours <= 0) return null;
    const h = Math.floor(totalHours);
    const m = Math.round((totalHours - h) * 60);
    return `${h}h ${m.toString().padStart(2, '0')}m`;
};

// UI labels used by the attendance table / status tags.
export type UiAttendanceStatus =
    | 'Present'
    | 'Late'
    | 'Leave'
    | 'Absent'
    | 'Half Day'
    | 'Weekend'
    | 'Holiday';

export interface AttendanceUiRow {
    key: string;
    date: string;
    rawDate: string;
    checkIn: string | null;
    checkOut: string | null;
    /** Raw ISO check-in/check-out times, and the shift in force that day — pre-fill the dispute form. */
    checkInTime: string | null;
    checkOutTime: string | null;
    shift: string | null;
    /** Days this day costs under the company's absent/late rule (0 when nothing). */
    deduction: number;
    hours: string | null;
    status: UiAttendanceStatus;
    /** Holiday title shown in place of the status when status is "Holiday". */
    holidayName?: string;
    isLate: boolean;
    lateMinutes?: number;
    disputeRaised: boolean;
    disputeStatus?: DisputeStatus;
}
