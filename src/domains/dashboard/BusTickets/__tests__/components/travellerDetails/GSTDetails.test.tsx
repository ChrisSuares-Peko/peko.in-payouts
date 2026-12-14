import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import GSTDetails from '../../../components/travellerDetails/GSTDetails';

const makeRef = () => ({ current: null as any });

const submit = async (ref: { current: any }) => {
    await act(async () => {
        await ref.current.submitForm();
    });
};

describe('GSTDetails', () => {
    it('hides the GST form until the checkbox is ticked', () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);

        expect(screen.getByText('I have a GST Number')).toBeInTheDocument();
        expect(screen.getByText('Optional')).toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Enter GST ID')).not.toBeInTheDocument();
        expect(ref.current).toBeNull();
    });

    it('shows all GST fields and exposes the form via formRef once ticked', () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);

        fireEvent.click(screen.getByRole('checkbox'));

        expect(screen.getByPlaceholderText('Enter registration name')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter GST ID')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter email ID')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter address')).toBeInTheDocument();
        expect(ref.current.values).toEqual({ gstName: '', gstId: '', gstEmail: '', gstAddress: '' });
    });

    it('requires every field when GST is opted in', async () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);
        fireEvent.click(screen.getByRole('checkbox'));

        await submit(ref);

        expect(await screen.findByText('Please enter the registration name')).toBeInTheDocument();
        expect(screen.getByText('Please enter the GST ID')).toBeInTheDocument();
        expect(screen.getByText('Please enter the email ID')).toBeInTheDocument();
        expect(screen.getByText('Please enter the address')).toBeInTheDocument();
    });

    it('validates GST number and email format', async () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);
        fireEvent.click(screen.getByRole('checkbox'));

        fireEvent.change(screen.getByPlaceholderText('Enter GST ID'), { target: { value: 'abc123' } });
        fireEvent.change(screen.getByPlaceholderText('Enter email ID'), { target: { value: 'not-an-email' } });
        await submit(ref);

        expect(await screen.findByText('Please enter a valid GST number')).toBeInTheDocument();
        expect(screen.getByText('Please enter a valid email ID')).toBeInTheDocument();
    });

    it('upper-cases the GST ID as it is typed', () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);
        fireEvent.click(screen.getByRole('checkbox'));

        fireEvent.change(screen.getByPlaceholderText('Enter GST ID'), { target: { value: '29abcde1234f1z5' } });

        expect(screen.getByPlaceholderText('Enter GST ID')).toHaveValue('29ABCDE1234F1Z5');
    });

    it('accepts a fully valid GST entry', async () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);
        fireEvent.click(screen.getByRole('checkbox'));

        fireEvent.change(screen.getByPlaceholderText('Enter registration name'), { target: { value: 'Peko Labs' } });
        fireEvent.change(screen.getByPlaceholderText('Enter GST ID'), { target: { value: '29ABCDE1234F1Z5' } });
        fireEvent.change(screen.getByPlaceholderText('Enter email ID'), { target: { value: 'gst@peko.one' } });
        fireEvent.change(screen.getByPlaceholderText('Enter address'), { target: { value: 'MG Road, Bangalore' } });
        await submit(ref);

        expect(ref.current.errors).toEqual({});
        expect(ref.current.values).toEqual({
            gstName: 'Peko Labs',
            gstId: '29ABCDE1234F1Z5',
            gstEmail: 'gst@peko.one',
            gstAddress: 'MG Road, Bangalore',
        });
    });

    it('removes the form (and clears formRef) when the checkbox is unticked', () => {
        const ref = makeRef();
        render(<GSTDetails formRef={ref} />);
        const checkbox = screen.getByRole('checkbox');

        fireEvent.click(checkbox);
        expect(ref.current).not.toBeNull();
        fireEvent.click(checkbox);

        expect(screen.queryByPlaceholderText('Enter GST ID')).not.toBeInTheDocument();
        expect(ref.current).toBeNull();
    });
});
