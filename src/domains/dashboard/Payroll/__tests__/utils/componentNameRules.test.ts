import { describe, expect, it } from 'vitest';

import { buildCompanySalaryCompFormSchema, buildDeductionCompFormSchema } from '../../schema/organizationSettings';
import { companyComponentNameError } from '../../utils/orgSettings/componentNameRules';

const earnings = [
    { id: 'e1', name: 'Basic Salary' },
    { id: 'e2', name: 'House Rent Allowance' },
    { id: 'e3', name: 'Other Allowance' },
];
const deductions = [{ id: 'd1', name: 'Canteen' }];
const check = (name: string, extra: { originalName?: string; selfId?: string } = {}) =>
    companyComponentNameError({ name, earnings, deductions, ...extra });

describe('companyComponentNameError', () => {
    it('refuses a name already in either list, any case or surrounding spaces', () => {
        expect(check('Basic Salary')).toBe('Basic Salary is already an earning. Choose a different name.');
        expect(check(' canteen ')).toBe('Canteen is already a deduction. Choose a different name.');
        expect(check('HOUSE RENT ALLOWANCE')).toBe(
            'House Rent Allowance is already an earning. Choose a different name.'
        );
    });

    it('refuses an alias of an existing component, both directions', () => {
        expect(check('HRA')).toBe('HRA is the same as House Rent Allowance, which already exists.');
        expect(check('basic pay')).toBe('basic pay is the same as Basic Salary, which already exists.');
        expect(
            companyComponentNameError({
                name: 'House Rent Allowance',
                earnings: [{ id: 'x', name: 'HRA' }],
                deductions: [],
            })
        ).toBe('House Rent Allowance is the same as HRA, which already exists.');
    });

    it('allows a new name, and an alias whose canonical form does not exist', () => {
        expect(check('Shift Allowance (Night)')).toBeNull();
        expect(check('DA')).toBeNull();
    });

    it('lets a row keep its own name and rename within its own alias family', () => {
        expect(check('House Rent Allowance', { originalName: 'House Rent Allowance', selfId: 'e2' })).toBeNull();
        expect(check('HRA', { originalName: 'House Rent Allowance', selfId: 'e2' })).toBeNull();
    });
});

describe('company form schemas', () => {
    const conflict = (name?: string | null) =>
        companyComponentNameError({ name, earnings, deductions });

    it('Add Earning refuses statutory names and duplicates before the API is called', async () => {
        const schema = buildCompanySalaryCompFormSchema(undefined, conflict);
        const nameError = (componentName: string) =>
            schema
                .validateAt('componentName', { componentName })
                .then(() => null)
                .catch((e: Error) => e.message);
        expect(await nameError('EPF')).toBe(
            "EPF is a statutory deduction and can't be added as an earning. It is already listed under Deductions."
        );
        expect(await nameError('Income Tax (TDS)')).toMatch(/^Income Tax \(TDS\) is a statutory deduction/);
        expect(await nameError('Canteen')).toBe('Canteen is already a deduction. Choose a different name.');
        expect(await nameError('HRA')).toBe('HRA is the same as House Rent Allowance, which already exists.');
        expect(await nameError('Shift Allowance (Night)')).toBeNull();
    });

    it('Add Deduction refuses earnings and their aliases before the API is called', async () => {
        const schema = buildDeductionCompFormSchema(undefined, conflict);
        const nameError = (deductionName: string) =>
            schema
                .validateAt('deductionName', { deductionName })
                .then(() => null)
                .catch((e: Error) => e.message);
        expect(await nameError('Basic Salary')).toBe('Basic Salary is already an earning. Choose a different name.');
        expect(await nameError('Basic')).toBe('Basic is the same as Basic Salary, which already exists.');
        expect(await nameError('Uniform (Recovery)')).toBeNull();
    });
});
