import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Modal } from 'antd';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import EPF from '../../../components/complianceSettings/EPF';

const updateApplicability = vi.fn();
let applicability: any;

vi.mock('../../../hooks/complianceSettings/useAddEpfSettingsApi', () => ({
    default: () => ({ handleSaveEpfData: vi.fn(), nextStep: vi.fn() }),
}));
vi.mock('../../../hooks/complianceSettings/useEpfApplicabilityApi', () => ({
    default: () => ({
        applicability,
        loading: false,
        updating: false,
        updateApplicability,
        updatingEarningsLine: false,
        updateEarningsLine: vi.fn(),
    }),
}));

const baseApplicability = {
    activeEmployeeCount: 5,
    mandatoryThreshold: 20,
    canDisable: true,
    hasProcessedPayroll: true,
    nextEffectiveMonth: 1,
    nextEffectiveYear: 2027,
    affectedPeriods: [
        { month: 1, year: 2027, partiallyPaid: false },
        { month: 4, year: 2027, partiallyPaid: false },
    ],
    history: [],
    showEmployeePfInEarnings: false,
    earningsLineHistory: [],
};

const renderEpf = () => render(<EPF complianceData={{ epf: {} }} />);
// antd's confirm also repeats the title in a hidden modal header — read the visible one.
const findConfirmTitle = () =>
    waitFor(() => {
        const titles = document.querySelectorAll('.ant-modal-confirm-title');
        expect(titles).toHaveLength(1);
        return titles[0] as HTMLElement;
    });

// The first render of the page is slow when the whole suite runs in parallel.
vi.setConfig({ testTimeout: 20000 });

describe('EPF applies to this establishment — confirmation on both on and off', () => {
    beforeEach(() => {
        updateApplicability.mockReset();
    });
    afterEach(() => {
        // A closing confirm animates out — drop it so the next test starts with none open.
        Modal.destroyAll();
        document.body.innerHTML = '';
    });

    it('turning off asks first and lists the months that change', async () => {
        applicability = { ...baseApplicability, isApplicable: true };
        renderEpf();
        fireEvent.click(screen.getByTestId('epf-applicable-switch'));

        expect(await findConfirmTitle()).toHaveTextContent('Turn EPF off for this establishment?');
        expect(
            screen.getByText(/PF is removed from every salary not marked as Paid\. Salaries already paid keep their PF\./)
        ).toBeInTheDocument();
        expect(screen.getByText(/January 2027, April 2027 and every later month/)).toBeInTheDocument();
        expect(updateApplicability).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Turn off EPF' }));
        await waitFor(() => expect(updateApplicability).toHaveBeenCalledWith(false));
    });

    it('turning on asks first too', async () => {
        applicability = { ...baseApplicability, isApplicable: false };
        renderEpf();
        fireEvent.click(screen.getByTestId('epf-applicable-switch'));

        expect(await findConfirmTitle()).toHaveTextContent('Turn EPF on for this establishment?');
        expect(
            screen.getByText(/PF is added to every salary not marked as Paid\. Salaries already paid do not change\./)
        ).toBeInTheDocument();
        expect(updateApplicability).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Turn on EPF' }));
        await waitFor(() => expect(updateApplicability).toHaveBeenCalledWith(true));
    });

    it('asks even when no payroll has been processed yet', async () => {
        applicability = { ...baseApplicability, isApplicable: true, hasProcessedPayroll: false };
        renderEpf();
        fireEvent.click(screen.getByTestId('epf-applicable-switch'));
        expect(await findConfirmTitle()).toHaveTextContent('Turn EPF off for this establishment?');
        expect(updateApplicability).not.toHaveBeenCalled();
    });

    it('Cancel changes nothing', async () => {
        applicability = { ...baseApplicability, isApplicable: true };
        renderEpf();
        fireEvent.click(screen.getByTestId('epf-applicable-switch'));
        await findConfirmTitle();

        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        });
        expect(updateApplicability).not.toHaveBeenCalled();
        expect(screen.getByTestId('epf-applicable-switch')).toBeChecked();
    });

    it('20 or more employees: the switch stays locked on', () => {
        applicability = { ...baseApplicability, isApplicable: true, canDisable: false, activeEmployeeCount: 22 };
        renderEpf();
        expect(screen.getByTestId('epf-applicable-switch')).toBeDisabled();
    });
});
