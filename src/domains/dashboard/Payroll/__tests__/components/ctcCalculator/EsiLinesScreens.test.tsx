import React from 'react';

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------------------
// Screen-level tests for the ESI lines (ticket: "ESI lines missing from the salary
// break-up"). The real screens and the real calculation engine run; only the data sources
// (org components, compliance settings, store) and the save APIs are mocked.
// ---------------------------------------------------------------------------------------

const org = vi.hoisted(() => ({
    salary: [
        { _id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, status: 'ACTIVE', isGlobal: true },
        { _id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, status: 'ACTIVE', isGlobal: true },
        { _id: 'conv', componentName: 'Conveyance Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 10, status: 'ACTIVE', isGlobal: true },
        { _id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', status: 'ACTIVE', isGlobal: true },
    ] as any[],
    deductions: [
        { _id: 'pf', deductionName: 'Provident Fund (PF)', calculationType: 'PERCENTAGE', salaryDeductionType: 'BASIC_SALARY', amountPercentage: 12, status: 'ACTIVE', isGlobal: true },
        // Org-default Professional Tax row — comes back with includePf; must not be listed or counted.
        { _id: 'pt', deductionName: 'Professional Tax', calculationType: 'FIXED', amountPercentage: 200, status: 'ACTIVE', isGlobal: true },
    ] as any[],
    compliance: undefined as any,
}));
const api = vi.hoisted(() => ({
    createEmployee: vi.fn(),
    createEmployeeDeductionComponent: vi.fn(),
    createEmployeeSalaryComponent: vi.fn(),
    reviseSalaryApi: vi.fn(),
    deleteEmployee: vi.fn(),
}));

vi.mock('react-lottie', () => ({ default: () => null }));
vi.mock('@src/hooks/store', () => {
    const state = {
        reducer: {
            auth: { id: 1, role: 'corporate' },
            employeeSettings: {
                employeeInformation: { dateOfJoin: '2026-12-01' },
                personalInformation: { email: 'new.hire@example.com' },
            },
            ctcCalculatorDraft: { draft: null },
            employee: { imageDetails: null },
            json: { data: [] },
        },
    };
    return { useAppSelector: (sel: any) => sel(state), useAppDispatch: () => vi.fn() };
});
vi.mock('../../../hooks/complianceSettings/useGetComplianceSettingsApi', () => ({
    useGetComplianceSettingsApi: () => ({ complianceData: org.compliance }),
}));
vi.mock('../../../hooks/complianceSettings/useEpfApplicabilityApi', () => ({
    default: () => ({ applicability: undefined }),
}));
vi.mock('../../../hooks/OrganizationSettings/useGetCurrentSalaryCompApi', () => ({
    useGetSalaryComponent: () => ({ data: org.salary }),
}));
vi.mock('../../../hooks/OrganizationSettings/useGetDeductionComponentApi', () => ({
    useGetAllDeductions: () => ({ data: org.deductions, tableLoading: false }),
}));
vi.mock('../../../hooks/employeeHooks/useGetSalaryComponentApi', () => ({
    useGetAllEmployeeSalaryComp: () => ({ data: org.salary, tableLoading: false }),
}));
vi.mock('../../../hooks/employeeOnboardingHooks/useUpdateEmployeeApi', () => ({
    default: () => ({ createEmployee: api.createEmployee }),
}));
vi.mock('../../../hooks/OrganizationSettings/useOrganizationSettingsApi', () => ({
    default: () => ({ updateSkipDashboard: vi.fn() }),
}));
vi.mock('../../../hooks/dashboardHooks/useDashboardApi', () => ({ invalidateDashboardCache: vi.fn() }));
vi.mock('../../../hooks/dashboardHooks/useGetEmployeeCount', () => ({ invalidateEmployeeCountCache: vi.fn() }));
vi.mock('../../../api/employeeApi/index', () => ({ deleteEmployee: api.deleteEmployee }));
vi.mock('../../../api/employeeProfileApi/index', () => ({
    createEmployeeDeductionComponent: api.createEmployeeDeductionComponent,
}));
vi.mock('../../../api/organizationSettings/index', () => ({
    createEmployeeSalaryComponent: api.createEmployeeSalaryComponent,
    reviseSalaryApi: api.reviseSalaryApi,
    getAllSalaryComponent: vi.fn(async () => null),
    getCurrentSalaryComponent: vi.fn(async () => ({ componentData: org.salary })),
}));
vi.mock('../../../hooks/employeeHooks/useBulkValidateApi', () => ({
    useBulkValidateApi: () => ({ validateEmployee: vi.fn(), loading: false }),
}));
vi.mock('../../../hooks/employeeHooks/useReportingStaffApi', () => ({
    default: () => ({ data: [], loading: false }),
}));

// eslint-disable-next-line import/first
import SalaryInfo from '../../../components/EmployeeProfile/SalaryInfo';
// eslint-disable-next-line import/first
import EmployeeModal from '../../../components/modals/BulkUploadCreateModal';
// eslint-disable-next-line import/first
import { SalaryStep, submitNewHireDeductions, useNewHireCtcSalary } from '../../../components/NewHire/NewHireSteps';
// eslint-disable-next-line import/first
import CtcCalculatorPage from '../../../pages/CtcCalculatorPage';

const ESI_ON = { epf: { pfWagesPolicy: 'CAPPED_15000', isApplicable: true }, esi: { isApplicable: true } };
const ESI_OFF = { epf: { pfWagesPolicy: 'CAPPED_15000', isApplicable: true }, esi: { isApplicable: false } };

const typeCtc = (value: number) => {
    const input = screen.getByPlaceholderText('e.g. 6,00,000');
    act(() => {
        fireEvent.change(input, { target: { value: String(value) } });
    });
};
// The "₹ X / month" value on the row whose label is `label`.
const rowValue = (label: string) => {
    const row = screen.getByText(label).closest('.group') as HTMLElement | null;
    const text = (row ?? (screen.getByText(label).parentElement as HTMLElement)).textContent || '';
    return text.match(/₹ [\d,.]+ \/ month/)?.[0];
};
const footerValue = (label: string) =>
    (screen.getByText(label).parentElement?.textContent || '').match(/₹ [\d,.]+ \/ month/)?.[0];
// True when `a` comes before `b` in the page (document order).
const isBefore = (a: Element, b: Element) => {
    const all = Array.from(document.body.querySelectorAll('*'));
    return all.indexOf(a) < all.indexOf(b);
};
const inOrder = (labels: string[]) =>
    labels.map(l => screen.getByText(l)).every((el, i, all) => i === 0 || isBefore(all[i - 1], el));

// Ticket figures for Annual CTC ₹2,36,000 (PF Employee is 12% of Basic ₹8,959.33 = ₹1,075.12, rounded to ₹1,075).
const expectTicketSample = () => {
    expect(footerValue('Gross Income')).toBe('₹ 17,918.67 / month');
    expect(rowValue("PF Employer's Contribution")).toBe('₹ 1,165 / month');
    expect(rowValue("ESI Employer's Contribution")).toBe('₹ 583 / month');
    expect(footerValue('Cost to Company (CTC)')).toBe('₹ 19,666.67 / month');
    expect(rowValue("PF Employee's Contribution")).toBe('₹ 1,075 / month');
    expect(rowValue("ESI Employee's Contribution")).toBe('₹ 135 / month');
    expect(footerValue('Total Deductions')).toBe('₹ 1,210 / month');
    expect(screen.getByText('₹ 16,708.67 / month')).toBeTruthy(); // Net Take-Home
    expect(screen.getByText('3.25% of Gross')).toBeTruthy();
    expect(screen.getByText('0.75% of Gross')).toBeTruthy();
    expect(screen.queryByText('Professional Tax')).toBeNull();
    expect(
        inOrder([
            "PF Employer's Contribution",
            "ESI Employer's Contribution",
            'Cost to Company (CTC)',
            "PF Employee's Contribution",
            "ESI Employee's Contribution",
            'Total Deductions',
        ])
    ).toBe(true);
};
const expectNoEsiLines = () => {
    expect(screen.queryByText("ESI Employer's Contribution")).toBeNull();
    expect(screen.queryByText("ESI Employee's Contribution")).toBeNull();
};

// The Add Employee and bulk-upload screens are heavy to render in jsdom.
vi.setConfig({ testTimeout: 30000 });

beforeEach(() => {
    org.compliance = ESI_ON;
    Object.values(api).forEach(fn => fn.mockReset());
});

describe('Payroll › CTC Calculator', () => {
    it('₹2,36,000 with ESI on: ticket figures on every line', () => {
        render(<CtcCalculatorPage />);
        typeCtc(236000);
        expectTicketSample();
    });

    it('lines appear and disappear as the CTC is typed across the ₹21,000 gross limit', () => {
        render(<CtcCalculatorPage />);
        typeCtc(276000);
        expect(rowValue("ESI Employer's Contribution")).toBe('₹ 682 / month');
        expect(rowValue("ESI Employee's Contribution")).toBe('₹ 158 / month');
        expect(footerValue('Cost to Company (CTC)')).toBe('₹ 23,000 / month');
        typeCtc(300000);
        expectNoEsiLines();
        expect(footerValue('Gross Income')).toBe('₹ 23,475 / month');
        typeCtc(236000);
        expect(rowValue("ESI Employer's Contribution")).toBe('₹ 583 / month');
    });

    it('ESI switched off for the company: no ESI lines, totals as before the fix', () => {
        org.compliance = ESI_OFF;
        render(<CtcCalculatorPage />);
        typeCtc(236000);
        expectNoEsiLines();
        expect(footerValue('Cost to Company (CTC)')).toBe('₹ 19,083.67 / month');
        expect(footerValue('Total Deductions')).toBe('₹ 1,075 / month');
        expect(screen.getByText('₹ 16,843.67 / month')).toBeTruthy();
    });

    it('compliance settings not loaded yet: ESI treated as on (the backend default)', () => {
        org.compliance = undefined;
        render(<CtcCalculatorPage />);
        typeCtc(236000);
        expect(rowValue("ESI Employer's Contribution")).toBe('₹ 583 / month');
    });

    it('EPF off: no PF rows, ESI Employee leads the deductions', () => {
        org.compliance = { epf: { pfWagesPolicy: 'CAPPED_15000', isApplicable: false }, esi: { isApplicable: true } };
        render(<CtcCalculatorPage />);
        typeCtc(236000);
        expect(screen.queryByText("PF Employee's Contribution")).toBeNull();
        expect(screen.queryByText("PF Employer's Contribution")).toBeNull();
        expect(screen.getByText("ESI Employee's Contribution")).toBeTruthy();
        expect(screen.getByText("ESI Employer's Contribution")).toBeTruthy();
    });

    it('before any CTC is entered: no ESI lines', () => {
        render(<CtcCalculatorPage />);
        expectNoEsiLines();
    });
});

describe('Payroll › Employees › Add Employee › Salary Information', () => {
    const renderAddEmployee = () =>
        render(
            <MemoryRouter>
                <SalaryInfo nextTab={vi.fn()} />
            </MemoryRouter>
        );

    it('₹2,36,000 with ESI on: ticket figures on every line', () => {
        renderAddEmployee();
        typeCtc(236000);
        expect(screen.getByText('= ₹ 19,667 / month')).toBeTruthy();
        expectTicketSample();
    });

    it('ESI off: no ESI lines', () => {
        org.compliance = ESI_OFF;
        renderAddEmployee();
        typeCtc(236000);
        expectNoEsiLines();
    });

    it('Create saves exactly what it saved before: same earnings, PF and PT rows, no ESI row, entered CTC', async () => {
        api.createEmployeeSalaryComponent.mockResolvedValue({});
        api.createEmployee.mockResolvedValue({ id: 'emp1' });
        api.createEmployeeDeductionComponent.mockResolvedValue({});
        api.reviseSalaryApi.mockResolvedValue({ success: true });
        renderAddEmployee();
        typeCtc(236000);
        fireEvent.click(screen.getByRole('button', { name: 'Create' }));
        await waitFor(() => expect(api.reviseSalaryApi).toHaveBeenCalled());

        const saved = api.createEmployeeDeductionComponent.mock.calls.map(([p]) => [p.deductionName, p.amountPercentage]);
        expect(saved).toEqual([
            ['Provident Fund (PF)', 1075],
            ['Professional Tax', 200], // still saved for payroll, as before
        ]);
        const earnings = api.createEmployeeSalaryComponent.mock.calls.map(([p]) => [p.componentName, p.amountPercentage]);
        expect(earnings).toEqual([
            ['Basic Salary', 50],
            ['House Rent Allowance', 50],
            ['Conveyance Allowance', 10],
            ['Other Allowance', 2687.8],
        ]);
        expect(api.reviseSalaryApi.mock.calls[0][0]).toMatchObject({ newAnnualCTC: 236000, isInitialHire: true });
    });
});

describe('Payroll › New Hire › Salary step', () => {
    const NewHireSalary = () => {
        const salary = useNewHireCtcSalary();
        return <SalaryStep salary={salary} />;
    };

    it('₹2,36,000 with ESI on: ticket figures on every line', async () => {
        render(<NewHireSalary />);
        await screen.findByPlaceholderText('e.g. 6,00,000');
        await waitFor(() => expect(screen.getByText('Basic Salary')).toBeTruthy());
        typeCtc(236000);
        expectTicketSample();
    });

    it('ESI off: no ESI lines', async () => {
        org.compliance = ESI_OFF;
        render(<NewHireSalary />);
        await waitFor(() => expect(screen.getByText('Basic Salary')).toBeTruthy());
        typeCtc(236000);
        expectNoEsiLines();
    });

    it('saving deductions persists PF and PT as before, no ESI row', async () => {
        api.createEmployeeDeductionComponent.mockResolvedValue({});
        const { calculateCtcBreakdown } = await import('../../../utils/ctcCalculator/calculateCtcBreakdown');
        const { mapDeductionComponentsToDeductions, mapSalaryComponentsToEarnings } = await import(
            '../../../utils/ctcCalculator/mapOrgComponentsToCtcModel'
        );
        const breakdown = calculateCtcBreakdown({
            annualCTC: 236000,
            epfPolicy: 'CAPPED_15000',
            esiApplicable: true,
            excludeProfessionalTax: true,
            earnings: mapSalaryComponentsToEarnings(org.salary),
            deductions: mapDeductionComponentsToDeductions(org.deductions),
        });
        await submitNewHireDeductions(breakdown, 'emp1', 1, 'corporate');
        expect(api.createEmployeeDeductionComponent.mock.calls.map(([p]) => p.deductionName)).toEqual([
            'Provident Fund (PF)',
            'Professional Tax',
        ]);
    });
});

describe('Payroll › Employees › Bulk upload › View and Edit row › Salary breakdown', () => {
    const renderRow = (annualCTC: number) =>
        render(
            <EmployeeModal
                open
                handleCancel={vi.fn()}
                employeeIndex={0}
                employeeData={{ fullName: 'Test', annualCTC, errors: [], validated: true } as any}
            />
        );

    it('₹2,36,000 with ESI on: summary line and break-up show the ticket figures', async () => {
        renderRow(236000);
        expect(await screen.findByText(/Net Take-Home ₹ 16,708.67/)).toBeTruthy();
        fireEvent.click(screen.getByText('Salary breakdown'));
        await screen.findByText("ESI Employer's Contribution");
        expectTicketSample();
    });

    it('ESI off: no ESI lines, net as before', async () => {
        org.compliance = ESI_OFF;
        renderRow(236000);
        expect(await screen.findByText(/Net Take-Home ₹ 16,843.67/)).toBeTruthy();
        fireEvent.click(screen.getByText('Salary breakdown'));
        await screen.findByText("PF Employee's Contribution");
        expectNoEsiLines();
    });
});
