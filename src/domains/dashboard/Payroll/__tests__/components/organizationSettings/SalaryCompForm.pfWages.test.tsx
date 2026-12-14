import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { describe, expect, it, vi } from 'vitest';

import SalaryCompForm from '../../../components/organizationSettings/SalaryComponents/SalaryCompForm';

vi.mock('../../../hooks/OrganizationSettings/useGetCurrentSalaryCompApi', () => ({
    useGetSalaryComponent: () => ({ data: [], generateSalaryCompDropdown: () => [] }),
}));

// "Counts as PF wages" on Add/Edit Earning (HR Settings > Salary Components).
const renderForm = (initialValues: Record<string, any>, selectedRecordData: any = null) =>
    render(
        <Formik initialValues={{ status: 'ACTIVE', countsAsPfWages: false, ...initialValues }} onSubmit={() => {}}>
            <SalaryCompForm selectedRecordData={selectedRecordData} />
        </Formik>
    );

// The full antd form renders slowly under jsdom (the first test also pays the warm-up) —
// over the 5s default, especially when the whole suite runs at once.
vi.setConfig({ testTimeout: 15000 });

const checkbox = () => screen.queryByRole('checkbox', { name: 'Counts as PF wages' });
const nameInput = () => screen.getByPlaceholderText('Enter component name');

describe('Counts as PF wages — Add/Edit Earning', () => {
    it('Edit Basic Salary: ticked and disabled', () => {
        const basic = { id: 'b', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', status: 'ACTIVE' };
        renderForm({ componentName: 'Basic Salary', calculationType: 'PERCENTAGE', countsAsPfWages: true }, basic);
        expect(checkbox()).toBeChecked();
        expect(checkbox()).toBeDisabled();
        expect(screen.getByText('PF is calculated on every earning that counts as PF wages.')).toBeInTheDocument();
    });

    it('Edit HRA: unticked and enabled, no note', () => {
        const hra = { id: 'h', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', status: 'ACTIVE' };
        renderForm({ componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE' }, hra);
        expect(checkbox()).not.toBeChecked();
        expect(checkbox()).toBeEnabled();
        expect(screen.queryByText('PF is calculated on every earning that counts as PF wages.')).not.toBeInTheDocument();
    });

    it('Edit the balancing component: no checkbox', () => {
        const special = { id: 's', componentName: 'Special Allowance', calculationType: 'BALANCING', status: 'ACTIVE' };
        renderForm({ componentName: 'Special Allowance', calculationType: 'BALANCING' }, special);
        expect(checkbox()).not.toBeInTheDocument();
    });

    it('Add Earning: the name drives the tick until HR touches it', () => {
        renderForm({ componentName: '', calculationType: 'FIXED' });

        fireEvent.change(nameInput(), { target: { value: 'Dearness Allowance' } });
        expect(checkbox()).toBeChecked();

        fireEvent.change(nameInput(), { target: { value: 'City Allowance' } });
        expect(checkbox()).not.toBeChecked();

        fireEvent.change(nameInput(), { target: { value: 'DA' } });
        expect(checkbox()).toBeChecked();
        fireEvent.click(checkbox()!); // HR unticks
        expect(checkbox()).not.toBeChecked();

        fireEvent.change(nameInput(), { target: { value: 'Dearness' } });
        fireEvent.change(nameInput(), { target: { value: 'DA' } });
        expect(checkbox()).not.toBeChecked();
    });
});
