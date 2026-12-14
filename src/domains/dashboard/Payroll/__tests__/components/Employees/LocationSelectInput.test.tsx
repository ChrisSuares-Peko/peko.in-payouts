import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Form } from 'antd';
import { Formik } from 'formik';
import { describe, expect, it, vi } from 'vitest';

import LocationSelectInput from '../../../components/Employees/LocationSelectInput';

vi.mock('../../../hooks/employeeHooks/useGetLocations', () => ({
    useGetLocations: () => ({ locations: ['Remote', 'Bengaluru', 'Mumbai'], isLoading: false }),
}));

const renderField = (location = '') => {
    let current: { location?: string | null } = { location };
    render(
        <Formik initialValues={{ location }} onSubmit={vi.fn()}>
            {({ values }) => {
                current = values;
                return (
                    <Form>
                        <LocationSelectInput name="location" />
                    </Form>
                );
            }}
        </Formik>
    );
    return { value: () => current.location };
};

const searchBox = () => screen.getByRole('combobox');
const openList = () => fireEvent.mouseDown(searchBox());
const type = (text: string) => {
    openList();
    fireEvent.change(searchBox(), { target: { value: text } });
};
const rows = () =>
    Array.from(document.querySelectorAll('.ant-select-item-option')).map(row => row.textContent);

describe('LocationSelectInput', () => {
    it('shows the placeholder, Remote first, the rest A to Z and the add row last', () => {
        renderField();
        expect(screen.getByText('Select location')).toBeInTheDocument();
        openList();
        expect(rows()).toEqual(['Remote', 'Bengaluru', 'Mumbai', ' Add location']);
    });

    it('filters while typing and Enter picks the highlighted match', async () => {
        const field = renderField();
        type('beng');
        expect(rows()).toEqual(['Bengaluru', ' Add "beng"']);
        fireEvent.keyDown(searchBox(), { key: 'Enter', keyCode: 13, which: 13 });
        await waitFor(() => expect(field.value()).toBe('Bengaluru'));
    });

    it('selects the existing spelling for a name typed in another case, with no add row', async () => {
        const field = renderField();
        type('MUMBAI');
        expect(rows()).toEqual(['Mumbai']);
        fireEvent.keyDown(searchBox(), { key: 'Enter', keyCode: 13, which: 13 });
        await waitFor(() => expect(field.value()).toBe('Mumbai'));
    });

    it('adds a new name from the add row, with spaces tidied, and lists it afterwards', async () => {
        const field = renderField();
        type('  Srinagar   Branch ');
        fireEvent.click(screen.getByText('Add "Srinagar Branch"', { exact: false }));
        await waitFor(() => expect(field.value()).toBe('Srinagar Branch'));
        openList();
        expect(rows()).toEqual(['Remote', 'Bengaluru', 'Mumbai', 'Srinagar Branch', ' Add location']);
    });

    it('Enter adds the typed name when nothing matches', async () => {
        const field = renderField();
        type('Pune');
        fireEvent.keyDown(searchBox(), { key: 'Enter', keyCode: 13, which: 13 });
        await waitFor(() => expect(field.value()).toBe('Pune'));
    });

    it('shows the message in red in place of the add row for a name that breaks the rules', () => {
        renderField();
        type('Sri@HQ');
        expect(screen.getByText('Location can have letters, numbers, spaces and , . & ( ) / - only')).toBeInTheDocument();
        expect(screen.queryByText(/Add "/)).not.toBeInTheDocument();
        type('-Pune');
        expect(screen.getByText('Location can have letters, numbers, spaces and , . & ( ) / - only')).toBeInTheDocument();
        type('A'.repeat(51));
        expect(screen.getByText('Location can be up to 50 characters')).toBeInTheDocument();
    });

    it('keeps the earlier value when typed text is left', async () => {
        const field = renderField('Mumbai');
        type('Somewhere New');
        fireEvent.blur(searchBox());
        await waitFor(() => expect(searchBox()).toHaveValue(''));
        expect(field.value()).toBe('Mumbai');
    });

    it('opens the add box from "+ Add location"; Add stays disabled until the name is valid', async () => {
        const field = renderField();
        openList();
        fireEvent.click(screen.getByText(/Add location/));
        const dialog = await screen.findByRole('dialog');
        const add = within(dialog).getByRole('button', { name: 'Add' });
        expect(add).toBeDisabled();

        const input = within(dialog).getByLabelText('Location name');
        fireEvent.change(input, { target: { value: 'Sri@HQ' } });
        expect(add).toBeDisabled();
        expect(within(dialog).getByText(/Location can have letters/)).toBeInTheDocument();

        fireEvent.change(input, { target: { value: ' bengaluru ' } });
        expect(add).toBeEnabled();
        fireEvent.click(add);
        // An existing name is selected in its existing spelling.
        await waitFor(() => expect(field.value()).toBe('Bengaluru'));
    });

    it('empties the field with the cross', async () => {
        const field = renderField('Mumbai');
        fireEvent.mouseDown(document.querySelector('.ant-select-clear') as Element);
        await waitFor(() => expect(field.value()).toBe(''));
    });
});
