import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ReviseSalaryModal from '../../../../components/employeeDetails/modals/ReviseSalaryModal';

vi.mock('../../../../components/ctcCalculator/CtcBreakdownCard', () => ({ default: () => null }));

// No epfPolicy → no live preview solve; only the inputs are under test here.
const breakdown = { annualCTC: 1200000, grossSalary: 96750, netTakeHome: 93750, earnings: [], deductions: [] } as any;

const renderModal = () => {
    render(
        <ReviseSalaryModal
            open
            employeeName="Kiran Kumar Goud"
            breakdown={breakdown}
            revisionHistory={[]}
            onCancel={vi.fn()}
            onSave={vi.fn()}
        />
    );
    return {
        ctc: screen.getByPlaceholderText('e.g. 12,00,000') as HTMLInputElement,
        pct: screen.getByDisplayValue('0') as HTMLInputElement,
        save: () => screen.getByRole('button', { name: /Revise CTC/ }),
    };
};

// The first render pays antd's Modal/Input setup — well past vitest's 5s default on slower machines.
describe('ReviseSalaryModal — New Annual CTC input', { timeout: 20000 }, () => {
    it('groups a valid whole-rupee CTC and enables Save', () => {
        const { ctc, pct, save } = renderModal();
        fireEvent.change(ctc, { target: { value: '1250000' } });
        expect(ctc.value).toBe('12,50,000');
        expect(pct.value).toBe('4.2');
        expect(save()).toBeEnabled();
    });

    it.each(['-1250000', '0bc', '12@50', '₹1250000', '12$#'])('does not accept "%s" (letters / special characters)', (typed) => {
        const { ctc, save } = renderModal();
        fireEvent.change(ctc, { target: { value: '12' } });
        fireEvent.change(ctc, { target: { value: typed } });
        expect(ctc.value).toBe('12');
        expect(save()).toBeEnabled();
    });

    it.each([
        ['1250000.75', '1250000.75', '', 'Enter the CTC in whole rupees.'],
        ['0', '0', '', 'Enter a CTC greater than ₹0.'],
        // From the ₹12,00,000 current CTC: (12,90,00,00,000 − 12,00,000) / 12,00,000 = 1074900%.
        ['12900000000', '12,90,00,00,000', '1074900.0', "CTC can't be more than ₹100 crore."],
    ])('"%s" shows as "%s", Increase % "%s", with "%s" and Save disabled', (typed, shown, increase, message) => {
        const { ctc, pct, save } = renderModal();
        fireEvent.change(ctc, { target: { value: typed } });
        expect(ctc.value).toBe(shown);
        expect(pct.value).toBe(increase);
        expect(screen.getByText(message)).toBeInTheDocument();
        expect(save()).toBeDisabled();
    });

    it('keeps Indian grouping while typing past ₹100 crore', () => {
        const { ctc } = renderModal();
        fireEvent.change(ctc, { target: { value: '12,00,00,000' } }); // ₹12 crore — valid
        fireEvent.change(ctc, { target: { value: '12,00,00,0000' } }); // a 0 typed at the end
        expect(ctc.value).toBe('1,20,00,00,000');
        fireEvent.change(ctc, { target: { value: '1,20,00,00,0000' } });
        expect(ctc.value).toBe('12,00,00,00,000');
    });

    it('stops at 11 digits — a longer number is not taken', () => {
        const { ctc } = renderModal();
        fireEvent.change(ctc, { target: { value: '12345678901234567' } });
        expect(ctc.value).toBe('');
    });

    it('ignores an Increase % that is not a percentage', () => {
        const { ctc, pct } = renderModal();
        fireEvent.change(pct, { target: { value: '1-2.3' } });
        expect(pct.value).toBe('0');
        fireEvent.change(pct, { target: { value: '10' } });
        expect(ctc.value).toBe('13,20,000');
    });
});
