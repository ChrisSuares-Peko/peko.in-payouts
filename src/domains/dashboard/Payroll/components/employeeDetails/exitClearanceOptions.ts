// Exit clearance statuses on Exit Information — the same values the payroll API accepts
// (utils/exitClearance.js). All three start at Pending when an employee is offboarded; an
// employee offboarded before these fields existed has none stored and shows Pending.
export type ExitClearanceField = 'recoveryStatus' | 'exitInterviewStatus' | 'nocStatus';

const option = (value: string, label: string, key: number) => ({ key, id: key, value, label, name: value });

export const EXIT_CLEARANCE_OPTIONS: Record<ExitClearanceField, ReturnType<typeof option>[]> = {
    recoveryStatus: [
        option('PENDING', 'Pending', 1),
        option('COMPLETED', 'Completed', 2),
        option('NOT_APPLICABLE', 'Not applicable', 3),
    ],
    exitInterviewStatus: [
        option('PENDING', 'Pending', 1),
        option('COMPLETED', 'Completed', 2),
        option('NOT_CONDUCTED', 'Not conducted', 3),
    ],
    nocStatus: [option('PENDING', 'Pending', 1), option('ISSUED', 'Issued', 2)],
};

export const DEFAULT_EXIT_CLEARANCE_STATUS = 'PENDING';

export const exitClearanceValue = (field: ExitClearanceField, value?: string | null) =>
    value || DEFAULT_EXIT_CLEARANCE_STATUS;

export const exitClearanceLabel = (field: ExitClearanceField, value?: string | null) => {
    const status = exitClearanceValue(field, value);
    return EXIT_CLEARANCE_OPTIONS[field].find(o => o.value === status)?.label ?? status;
};
