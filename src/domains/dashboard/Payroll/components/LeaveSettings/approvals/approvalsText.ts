import dayjs from 'dayjs';

import {
    ApprovalPerson,
    Approver,
    Endorser,
    LeaveApprovalsResponse,
} from '../../../api/leaveApprovals';

// Approvals page: dropdown values and options, the email-copy summary and "Last saved".
// A dropdown value is the approver type, or "person:<employee id>" for a named person.

const PERSON_PREFIX = 'person:';

export const approverValue = (approver: Approver | Endorser) =>
    approver.type === 'PERSON' && approver.employee
        ? `${PERSON_PREFIX}${approver.employee}`
        : approver.type;

export const approverFromValue = <T extends Approver | Endorser>(value: string): T =>
    (value.startsWith(PERSON_PREFIX)
        ? { type: 'PERSON', employee: value.slice(PERSON_PREFIX.length) }
        : { type: value, employee: null }) as T;

type People = LeaveApprovalsResponse['people'];
type Former = LeaveApprovalsResponse['formerPeople'];

const personLabel = (person: ApprovalPerson) =>
    person.designation ? `${person.name} · ${person.designation}` : person.name;

// A saved person who's no longer in the lists still needs a label (shown as not available).
const formerOptions = (former: Former, selected: (string | null)[]) =>
    former
        .filter(person => selected.includes(person.id))
        .map(person => ({
            value: `${PERSON_PREFIX}${person.id}`,
            label: `${person.name} (no longer available)`,
            disabled: true,
        }));

// Shown (greyed out) when a list has no one, so HR knows how to fill it.
const hint = (value: string, label: string) => ({ value, label, disabled: true });
const NO_APPROVERS_HINT =
    'No CEO or managers yet: set Designation and Reporting Manager on employee profiles';
const NO_COPIES_HINT =
    'No one to copy yet: add a CEO, managers, or people in an HR or Admin department';

// "A specific person": the CEO, then managers.
const specificPerson = (people: People, former: Former, selected: (string | null)[]) => {
    const options = [
        ...[...people.ceo, ...people.managers].map(person => ({
            value: `${PERSON_PREFIX}${person.id}`,
            label: personLabel(person),
        })),
        ...formerOptions(former, selected),
    ];
    return {
        label: 'A specific person',
        options: options.length ? options : [hint('__no-approvers', NO_APPROVERS_HINT)],
    };
};

export const levelOptions = (
    people: People,
    former: Former,
    selected: string | null,
    withNone: boolean
) => [
    { value: 'MANAGER', label: 'Reporting manager' },
    { value: 'HR', label: 'Admin / HR (approved in Payroll)' },
    specificPerson(people, former, [selected]),
    ...(withNone ? [{ value: 'NONE', label: 'None (level 1 is final)' }] : []),
];

export const endorserOptions = (people: People, former: Former, selected: string | null) => [
    { value: 'SKIP_MANAGER', label: 'Skip level manager' },
    specificPerson(people, former, [selected]),
];

/** Person 1–4: No one, then CEO, Managers, HR and Admin. Someone picked elsewhere is greyed out. */
export const copyOptions = (
    people: People,
    former: Former,
    picked: (string | null)[],
    slot: number
) => {
    const takenElsewhere = new Set(picked.filter((id, i) => id && i !== slot) as string[]);
    const option = (person: ApprovalPerson) => ({
        value: person.id,
        label: person.hasEmail ? personLabel(person) : `${personLabel(person)} (no email)`,
        disabled: !person.hasEmail || takenElsewhere.has(person.id),
    });
    const formers = former
        .filter(person => picked[slot] === person.id)
        .map(person => ({
            value: person.id,
            label: `${person.name} (no longer available)`,
            disabled: true,
        }));
    const nobody = !people.ceo.length && !people.managers.length && !people.hrAdmin.length;
    return [
        { value: '', label: 'No one' },
        ...(nobody ? [hint('__no-copies', NO_COPIES_HINT)] : []),
        ...(people.ceo.length ? [{ label: 'CEO', options: people.ceo.map(option) }] : []),
        ...(people.managers.length
            ? [{ label: 'Managers', options: people.managers.map(option) }]
            : []),
        ...(people.hrAdmin.length
            ? [{ label: 'HR and Admin', options: people.hrAdmin.map(option) }]
            : []),
        ...formers,
    ];
};

// "2 people get a copy: Meera Iyer, Rahul Shah."
export const copiesSummary = (on: boolean, picked: (string | null)[], people: People) => {
    if (!on) return 'Off: only the approver at each level gets the email.';
    const everyone = [...people.ceo, ...people.managers, ...people.hrAdmin];
    const names = picked
        .filter(Boolean)
        .map(id => everyone.find(person => person.id === id)?.name)
        .filter(Boolean) as string[];
    if (!names.length) return 'No one selected yet.';
    return `${names.length} ${names.length === 1 ? 'person gets' : 'people get'} a copy: ${names.join(', ')}.`;
};

export const lastSavedText = (savedAt: string | null) =>
    savedAt
        ? `Last saved ${dayjs(savedAt).format('D MMM, h:mm A')}`
        : 'Not saved yet: using the defaults';

// Saved people who are no longer available, so the page can ask HR to pick someone else.
export const unavailableIn = (value: string | null | undefined, former: Former) =>
    !!value &&
    former.some(person => value === person.id || value === `${PERSON_PREFIX}${person.id}`);
