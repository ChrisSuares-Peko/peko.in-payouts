import React from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PreviousEmployerNotRecordedStrip, {
    previousEmployerNotRecordedText,
} from '../../../components/Reports/PreviousEmployerNotRecordedStrip';

const two = {
    count: 2,
    employees: [
        { employeeId: 'a', name: 'Name A' },
        { employeeId: 'b', name: 'Name B' },
    ],
};

describe('PreviousEmployerNotRecordedStrip', () => {
    it('Run Payroll wording', () => {
        expect(previousEmployerNotRecordedText(two, 'runPayroll')).toBe(
            "2 employees who joined this tax year have no previous employer recorded: Name A, Name B. Enter the previous employer's salary and TDS, or confirm there was none, from TDS details on the salary profile."
        );
    });

    it('Reports › TDS wording, one employee', () => {
        expect(
            previousEmployerNotRecordedText({ count: 1, employees: [{ employeeId: 'a', name: 'Neha Kulkarni' }] }, 'tdsReport')
        ).toBe(
            "1 employee who joined this tax year has no previous employer recorded: Neha Kulkarni. Open the row's TDS details to enter the previous employer or confirm there was none."
        );
    });

    it('renders nothing when everyone is recorded', () => {
        const { container } = render(<PreviousEmployerNotRecordedStrip data={{ count: 0, employees: [] }} place="tdsReport" />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders the strip', () => {
        render(<PreviousEmployerNotRecordedStrip data={two} place="tdsReport" />);
        expect(screen.getByTestId('previous-employer-not-recorded')).toHaveTextContent('Name A, Name B');
    });
});
