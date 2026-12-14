import React, { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ChooseStep, { ChooseRow } from '../../../components/ReviseCtc/ChooseStep';

// 12 employees → two pages at the default 10 per page.
const employees = Array.from({ length: 12 }, (_, i) => ({
    employeeId: `emp${i + 1}`,
    name: i === 11 ? 'Zoya Khan' : `Employee ${i + 1}`,
    employeeCode: `EMP${i + 1}`,
    departmentId: null,
    departmentName: null,
    designation: null,
    basicMonthly: 30000,
    currentAnnualCTC: 720000,
    latestRevision: null,
    pfCeiling: null,
    error: null,
})) as any[];

// Stands in for the page: ticks are tickOverrides over a starting state, as in ReviseCtc.tsx.
const Harness: React.FC<{ startTicked?: string[] }> = ({ startTicked = [] }) => {
    const [ticks, setTicks] = useState<Record<string, boolean>>(
        Object.fromEntries(startTicked.map(id => [id, true]))
    );
    const rows: ChooseRow[] = employees.map(e => ({
        ...e,
        ticked: !!ticks[e.employeeId],
        revisedOnOrAfter: false,
        newCtc: 756000,
    }));
    const tickedCount = rows.filter(r => r.ticked).length;
    return (
        <>
            <span data-testid="ticked-count">{tickedCount}</span>
            <ChooseStep
                candidates={{ employees, departments: [], designations: [], preset: null } as any}
                rows={rows}
                isPreset={false}
                scope="ALL"
                onScopeChange={vi.fn()}
                departmentId={null}
                onDepartmentChange={vi.fn()}
                designation={null}
                onDesignationChange={vi.fn()}
                selectedIds={[]}
                onSelectedIdsChange={vi.fn()}
                rule={{ type: 'PERCENT', value: 5 }}
                onRuleChange={vi.fn()}
                effectiveDate={null}
                onEffectiveDateChange={vi.fn()}
                reason=""
                onReasonChange={vi.fn()}
                customReason=""
                onCustomReasonChange={vi.fn()}
                onToggle={(id, ticked) => setTicks(prev => ({ ...prev, [id]: ticked }))}
                onToggleAll={(ids, ticked) =>
                    setTicks(prev => ({ ...prev, ...Object.fromEntries(ids.map(id => [id, ticked])) }))
                }
                onCtcChange={vi.fn()}
                canPreview={false}
                previewing={false}
                onPreview={vi.fn()}
            />
        </>
    );
};

// antd renders the header row twice with a horizontal scroll (a measuring copy) — use the first.
const header = (label = 'Tick all employees') => screen.getAllByLabelText(label)[0] as HTMLInputElement;
const isDash = (input: HTMLInputElement) => !!input.closest('.ant-checkbox-indeterminate');
const ticked = () => Number(screen.getByTestId('ticked-count').textContent);

describe('Bulk Revise CTC — header checkbox covers every page', { timeout: 20000 }, () => {
    it('nobody ticked: empty, and clicking ticks all pages', () => {
        render(<Harness />);
        expect(header().checked).toBe(false);
        expect(isDash(header())).toBe(false);
        fireEvent.click(header());
        expect(ticked()).toBe(12); // page 2's two employees too
        expect(header().checked).toBe(true);
    });

    it('everyone ticked: ticked, and clicking unticks all pages', () => {
        render(<Harness startTicked={employees.map(e => e.employeeId)} />);
        expect(header().checked).toBe(true);
        fireEvent.click(header());
        expect(ticked()).toBe(0);
    });

    it('some ticked on another page only: shows a dash on page 1, and clicking ticks all', () => {
        render(<Harness startTicked={['emp12']} />); // on page 2
        expect(isDash(header())).toBe(true);
        fireEvent.click(header());
        expect(ticked()).toBe(12);
    });

    it('with a search active, acts only on the matching employees', () => {
        render(<Harness />);
        fireEvent.change(screen.getByPlaceholderText('Search by name, ID or department'), {
            target: { value: 'Zoya' },
        });
        fireEvent.click(header('Tick all matching employees'));
        expect(ticked()).toBe(1);
    });
});
