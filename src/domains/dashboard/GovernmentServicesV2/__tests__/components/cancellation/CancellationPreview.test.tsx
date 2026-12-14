import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CancellationPreview from '../../../components/cancellation/CancellationPreview';
import { GstCancellationValues } from '../../../types';
import { EMPTY_CANCELLATION_VALUES } from '../../../utils/gstCancellationForm';

vi.setConfig({ testTimeout: 30000 });

const onEdit = vi.fn();

const filledValues: GstCancellationValues = {
    ...EMPTY_CANCELLATION_VALUES,
    selectedVendorBusinessId: '555',
    salutation: 'Mr.',
    gstin: '29ABCDE1234F1Z5',
    selectedDirectorId: 'P1',
    authorizedPerson: 'John Doe',
    reasonForCancellation: 'Business closed permanently',
};

const renderPreview = (values: GstCancellationValues = filledValues, businessName = 'Peko Pvt Ltd') =>
    render(<CancellationPreview values={values} businessName={businessName} onEdit={onEdit} />);

// Each row renders its label and value as sibling Text nodes inside one Flex.
const valueFor = (label: string) => screen.getByText(label).nextElementSibling?.textContent;

describe('CancellationPreview', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the heading and every row label', () => {
        renderPreview();

        expect(screen.getByText('Cancellation Details')).toBeInTheDocument();
        ['Business Name', 'GSTIN', 'Authorized Person', 'Reason for Cancellation', 'Verification', 'Date'].forEach((label) =>
            expect(screen.getByText(label)).toBeInTheDocument()
        );
    });

    it('shows the business name, form values and the salutation-prefixed authorized person', () => {
        renderPreview();

        expect(valueFor('Business Name')).toBe('Peko Pvt Ltd');
        expect(valueFor('GSTIN')).toBe('29ABCDE1234F1Z5');
        expect(valueFor('Authorized Person')).toBe('Mr. John Doe');
        expect(valueFor('Reason for Cancellation')).toBe('Business closed permanently');
        expect(valueFor('Verification')).toBe('I, Mr. John Doe, hereby confirm the above declaration.');
    });

    it("shows today's date in en-GB format", () => {
        renderPreview();

        expect(valueFor('Date')).toBe(new Date().toLocaleDateString('en-GB'));
    });

    it('omits the salutation when none is selected', () => {
        renderPreview({ ...filledValues, salutation: '' });

        expect(valueFor('Authorized Person')).toBe('John Doe');
        expect(valueFor('Verification')).toBe('I, John Doe, hereby confirm the above declaration.');
    });

    it('shows dashes for empty values and skips the verification without an authorized person', () => {
        renderPreview({ ...EMPTY_CANCELLATION_VALUES, salutation: 'Mr.' }, '');

        expect(valueFor('Business Name')).toBe('—');
        expect(valueFor('GSTIN')).toBe('—');
        expect(valueFor('Authorized Person')).toBe('—');
        expect(valueFor('Reason for Cancellation')).toBe('—');
        expect(valueFor('Verification')).toBe('—');
    });

    it('edits step 0', () => {
        renderPreview();

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        expect(onEdit).toHaveBeenCalledWith(0);
    });
});
