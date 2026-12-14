import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import VendorDirectorSelect from '../../../components/vendorDirector/VendorDirectorSelect';

vi.setConfig({ testTimeout: 30000 });

const OPTIONS = [
    { label: 'John Doe', value: 'P1' },
    { label: 'Jane Roe', value: 'P2' },
];

const onSelectDirector = vi.fn();
const onAddDirector = vi.fn();

const renderSelect = (
    props: Partial<Parameters<typeof VendorDirectorSelect>[0]> = {},
    formik: { value?: string; touched?: boolean; error?: string } = {}
) =>
    render(
        <Formik
            initialValues={{ selectedDirectorId: formik.value ?? '' }}
            initialTouched={formik.touched ? { selectedDirectorId: true } : {}}
            initialErrors={formik.error ? { selectedDirectorId: formik.error } : {}}
            onSubmit={vi.fn()}
        >
            <VendorDirectorSelect
                name="selectedDirectorId"
                options={OPTIONS}
                placeholder="Select the authorized person"
                isDisabled={false}
                onSelectDirector={onSelectDirector}
                onAddDirector={onAddDirector}
                {...props}
            />
        </Formik>
    );

const openDropdown = () => fireEvent.mouseDown(document.getElementById('selectedDirectorId')!);
const selectRoot = () => document.querySelector('.ant-select') as HTMLElement;

describe('VendorDirectorSelect', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the default label as required', () => {
        renderSelect();

        expect(screen.getByText('Authorized Person', { selector: 'label, label *' })).toBeInTheDocument();
        expect(document.querySelector('.ant-form-item-required')).toBeInTheDocument();
    });

    it('renders a custom label', () => {
        renderSelect({ label: 'Signatory' });

        expect(screen.getByText('Signatory', { selector: 'label, label *' })).toBeInTheDocument();
    });

    it('shows the placeholder when nothing is selected', () => {
        renderSelect();

        expect(screen.getByText('Select the authorized person')).toBeInTheDocument();
    });

    it('shows the label of the selected director', () => {
        renderSelect({}, { value: 'P2' });

        expect(document.querySelector('.ant-select-selection-item')).toHaveTextContent('Jane Roe');
    });

    it('falls back to the placeholder when the value is not among the options', () => {
        renderSelect({}, { value: 'UNKNOWN' });

        expect(document.querySelector('.ant-select-selection-item')).not.toBeInTheDocument();
        expect(screen.getByText('Select the authorized person')).toBeInTheDocument();
    });

    it('disables the select', () => {
        renderSelect({ isDisabled: true });

        expect(selectRoot()).toHaveClass('ant-select-disabled');
    });

    it('lists the options and reports the chosen director id', async () => {
        renderSelect();

        openDropdown();
        fireEvent.click(await screen.findByText('Jane Roe', { selector: '.ant-select-item-option-content' }));

        expect(onSelectDirector).toHaveBeenCalledTimes(1);
        expect(onSelectDirector.mock.calls[0][0]).toBe('P2');
    });

    it('offers Add Director below the options', async () => {
        renderSelect();

        openDropdown();
        fireEvent.click(await screen.findByText('Add Director'));

        expect(onAddDirector).toHaveBeenCalledTimes(1);
        expect(onSelectDirector).not.toHaveBeenCalled();
    });

    it('triggers Add Director from the keyboard', async () => {
        renderSelect();

        openDropdown();
        const addButton = (await screen.findByText('Add Director')).closest('[role="button"]')!;
        fireEvent.keyDown(addButton, { key: 'Enter' });
        fireEvent.keyDown(addButton, { key: ' ' });
        fireEvent.keyDown(addButton, { key: 'a' });

        expect(onAddDirector).toHaveBeenCalledTimes(2);
    });

    it('shows only Add Director when there are no options', async () => {
        renderSelect({ options: [] });

        openDropdown();

        expect(await screen.findByText('Add Director')).toBeInTheDocument();
        expect(document.querySelector('.ant-select-item-option')).not.toBeInTheDocument();
        expect(document.querySelector('.ant-divider')).not.toBeInTheDocument();
    });

    it('shows the validation error once touched', () => {
        renderSelect({}, { touched: true, error: 'Please select the authorized person' });

        expect(screen.getByText('Please select the authorized person')).toBeInTheDocument();
        expect(document.querySelector('.ant-form-item-has-error')).toBeInTheDocument();
    });

    it('hides the error while untouched', () => {
        renderSelect({}, { error: 'Please select the authorized person' });

        expect(screen.queryByText('Please select the authorized person')).not.toBeInTheDocument();
    });
});
