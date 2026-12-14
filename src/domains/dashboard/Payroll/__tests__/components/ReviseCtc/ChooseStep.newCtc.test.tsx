import React, { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ChooseStep, { ChooseRow } from '../../../components/ReviseCtc/ChooseStep';

// Sourav Chatterjee from the ticket: current CTC ₹7,20,000, rule +5% → ₹7,56,000.
const RULE_FIGURE = 756000;
const employee = {
    employeeId: 'emp306',
    name: 'Sourav Chatterjee',
    employeeCode: 'EMP306',
    departmentId: null,
    departmentName: null,
    designation: null,
    basicMonthly: 30000,
    currentAnnualCTC: 720000,
    latestRevision: null,
    pfCeiling: null,
    error: null,
} as any;

// Stands in for the page: New CTC is the typed override, else the rule's figure — same as
// ReviseCtc.tsx's rows/onCtcChange.
const Harness = () => {
    const [overrides, setOverrides] = useState<Record<string, number>>({});
    const has = Object.prototype.hasOwnProperty.call(overrides, employee.employeeId);
    const rows: ChooseRow[] = [
        { ...employee, ticked: true, revisedOnOrAfter: false, newCtc: has ? overrides[employee.employeeId] : RULE_FIGURE },
    ];
    return (
        <ChooseStep
            candidates={{ employees: [employee], departments: [], designations: [], preset: null } as any}
            rows={rows}
            isPreset={false}
            scope="SELECTED"
            onScopeChange={vi.fn()}
            departmentId={null}
            onDepartmentChange={vi.fn()}
            designation={null}
            onDesignationChange={vi.fn()}
            selectedIds={[employee.employeeId]}
            onSelectedIdsChange={vi.fn()}
            rule={{ type: 'PERCENT', value: 5 }}
            onRuleChange={vi.fn()}
            effectiveDate={null}
            onEffectiveDateChange={vi.fn()}
            reason=""
            onReasonChange={vi.fn()}
            customReason=""
            onCustomReasonChange={vi.fn()}
            onToggle={vi.fn()}
            onToggleAll={vi.fn()}
            onCtcChange={(id, value) =>
                setOverrides(prev => {
                    const next = { ...prev };
                    if (value == null) delete next[id];
                    else next[id] = value;
                    return next;
                })
            }
            canPreview={false}
            previewing={false}
            onPreview={vi.fn()}
        />
    );
};

const box = () => screen.getByLabelText('New CTC for Sourav Chatterjee') as HTMLInputElement;

describe('Bulk Revise CTC — New CTC box', { timeout: 20000 }, () => {
    it('stays empty while focused after clearing, so the next figure is taken as typed', () => {
        render(<Harness />);
        expect(box().value).toBe('7,56,000');

        fireEvent.focus(box());
        fireEvent.change(box(), { target: { value: '800000' } });
        fireEvent.change(box(), { target: { value: '' } }); // select all + Backspace
        expect(box().value).toBe(''); // not refilled with 7,56,000

        fireEvent.change(box(), { target: { value: '750000' } });
        expect(box().value).toBe('750000');
        fireEvent.blur(box());
        expect(box().value).toBe('7,50,000');
    });

    it('brings the rule figure back only when left empty', () => {
        render(<Harness />);
        fireEvent.focus(box());
        fireEvent.change(box(), { target: { value: '' } });
        expect(box().value).toBe('');
        fireEvent.blur(box());
        expect(box().value).toBe('7,56,000');
    });

    it('keeps a typed 0 as 0 (flagged), not ₹1', () => {
        render(<Harness />);
        fireEvent.focus(box());
        fireEvent.change(box(), { target: { value: '0' } });
        fireEvent.blur(box());
        expect(box().value).toBe('0');
        expect(screen.getByText('Enter a CTC above ₹0')).toBeInTheDocument();
    });
});
