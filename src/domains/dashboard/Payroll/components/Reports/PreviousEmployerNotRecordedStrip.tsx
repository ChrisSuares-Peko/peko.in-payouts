import React from 'react';

import { Alert } from 'antd';

import { PreviousEmployerNotRecorded } from '../../types/salaryProfileTypes/employeeSalaryTable';

// Where the strip is shown decides how it ends — both say where to enter the figures.
const ENDINGS = {
    runPayroll:
        "Enter the previous employer's salary and TDS, or confirm there was none, from TDS details on the salary profile.",
    tdsReport: "Open the row's TDS details to enter the previous employer or confirm there was none.",
};

// "2 employees who joined this tax year have no previous employer recorded: Name A, Name B."
export const previousEmployerNotRecordedText = (
    { count, employees }: PreviousEmployerNotRecorded,
    place: keyof typeof ENDINGS
) => {
    const subject =
        count === 1
            ? '1 employee who joined this tax year has'
            : `${count} employees who joined this tax year have`;
    const names = employees.map(e => e.name).filter(Boolean).join(', ');
    return `${subject} no previous employer recorded${names ? `: ${names}` : ''}. ${ENDINGS[place]}`;
};

type Props = {
    data: PreviousEmployerNotRecorded | null;
    place: keyof typeof ENDINGS;
    className?: string;
};

// Information only — it never blocks Mark as Paid.
const PreviousEmployerNotRecordedStrip = ({ data, place, className }: Props) => {
    if (!data || data.count === 0) return null;
    return (
        <Alert
            type="warning"
            showIcon
            className={className}
            data-testid="previous-employer-not-recorded"
            message={previousEmployerNotRecordedText(data, place)}
        />
    );
};

export default PreviousEmployerNotRecordedStrip;
