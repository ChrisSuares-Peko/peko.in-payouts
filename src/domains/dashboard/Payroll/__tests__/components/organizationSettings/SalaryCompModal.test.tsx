import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getBasicRuleImpactApi } from '../../../api/organizationSettings/index';
import SalaryCompModal from '../../../components/organizationSettings/SalaryComponents/SalaryCompModal';

const updateSalaryCompAction = vi.fn().mockResolvedValue({});

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => vi.fn(),
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 7 } } }),
}));

vi.mock('@components/molecular/freshChat/hooks/useHideWidgetOnDrawer', () => ({
    default: () => undefined,
}));

vi.mock('../../../api/organizationSettings/index', () => ({
    getBasicRuleImpactApi: vi.fn(),
}));

vi.mock('../../../hooks/OrganizationSettings/useCompanyComponentNames', () => ({
    useCompanyComponentNames: () => ({ earnings: [], deductions: [] }),
}));

vi.mock('../../../hooks/OrganizationSettings/useSalaryComponentApi', () => ({
    useSalaryCompActions: () => ({
        updateSalaryCompAction,
        addSalaryCompAction: vi.fn(),
        addEmployeeSalaryCompAction: vi.fn(),
        updateEmployeeSalaryCompAction: vi.fn(),
        isAdding: false,
        isUpdating: false,
        isGeneralAdding: false,
        isGeneralUpdating: false,
    }),
}));

// Stands in for the form: a button that moves Basic to "% of CTC".
vi.mock('../../../components/organizationSettings/SalaryComponents/SalaryCompForm', () => {
    const SwitchBasisForm = () => {
        const { setFieldValue } = useFormikContext<any>();
        return (
            <button type="button" onClick={() => setFieldValue('calculationBasis', 'CTC')}>
                Switch to CTC
            </button>
        );
    };
    return { default: SwitchBasisForm };
});

const basicTemplate = {
    id: 'basicTpl',
    componentName: 'Basic Salary',
    calculationType: 'PERCENTAGE',
    calculationBasis: 'GROSS_SALARY',
    amountPercentage: 50,
    status: 'ACTIVE',
};

const renderModal = () =>
    render(
        <SalaryCompModal
            open
            isEmployeeSpecific={false}
            handleCancel={vi.fn()}
            selectedRecordData={basicTemplate}
            reloadTable={vi.fn()}
        />
    );

describe('SalaryCompModal — company Basic rule change', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getBasicRuleImpactApi).mockResolvedValue({
            changed: true,
            ruleLabel: '50% of CTC',
            effectiveMonth: 10,
            effectiveYear: 2026,
            affectedCount: 12,
            takeHomeChangedCount: 3,
            employees: [],
            failed: [],
            overBudgetMessage: null,
        });
    });

    it('asks for confirmation with the impact before saving', async () => {
        renderModal();

        fireEvent.click(screen.getByText('Switch to CTC'));
        fireEvent.click(screen.getByText('Submit'));

        expect(
            await screen.findByText('Are you sure you want to change Basic to 50% of CTC?')
        ).toBeInTheDocument();
        expect(
            screen.getByText(/split changes for all employees from the next payroll/)
        ).toHaveTextContent('October 2026');
        expect(screen.getByText('CTC stays the same.')).toBeInTheDocument();
        // No employee counts in the confirmation.
        expect(screen.queryByText(/Take-home/)).not.toBeInTheDocument();
        expect(screen.queryByText(/of the 12 employees/)).not.toBeInTheDocument();
        expect(screen.getByText('Payslips already paid are not changed.')).toBeInTheDocument();
        expect(getBasicRuleImpactApi).toHaveBeenCalledWith(
            expect.objectContaining({
                id: 'basicTpl',
                calculationType: 'PERCENTAGE',
                calculationBasis: 'CTC',
                amountPercentage: 50,
            })
        );
        expect(updateSalaryCompAction).not.toHaveBeenCalled();

        fireEvent.click(screen.getByText('Yes'));

        await waitFor(() =>
            expect(updateSalaryCompAction).toHaveBeenCalledWith(
                expect.objectContaining({ calculationBasis: 'CTC' }),
                'basicTpl'
            )
        );
    });

    it('does not save when HR answers No', async () => {
        renderModal();

        fireEvent.click(screen.getByText('Switch to CTC'));
        fireEvent.click(screen.getByText('Submit'));
        fireEvent.click(await screen.findByText('No'));

        expect(updateSalaryCompAction).not.toHaveBeenCalled();
    });

    it('saves straight away when the Basic rule is unchanged', async () => {
        renderModal();

        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => expect(updateSalaryCompAction).toHaveBeenCalled());
        expect(getBasicRuleImpactApi).not.toHaveBeenCalled();
    });
});
