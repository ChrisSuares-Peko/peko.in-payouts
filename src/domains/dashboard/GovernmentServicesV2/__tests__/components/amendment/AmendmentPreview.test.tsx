import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AmendmentPreview from '../../../components/amendment/AmendmentPreview';
import { GstAmendmentValues } from '../../../types';
import { EMPTY_AMENDMENT_VALUES } from '../../../utils/gstAmendmentForm';

const values: GstAmendmentValues = {
    ...EMPTY_AMENDMENT_VALUES,
    selectedVendorBusinessId: '555',
    salutation: 'Mr.',
    selectedDirectorId: 'P-1',
    authorizedPerson: 'John Doe',
    gstin: '29ABCDE1234F1Z5',
    amendmentTypes: ['Business Activity Change', 'APOB Address Change'],
    reasonForAmendment: 'Adding a new line of business',
    natureOfBusinessActivity: ['Import', 'Leasing Business'],
    hsnItems: [
        { code: '1001', description: 'Wheat' },
        { code: '1006', description: 'Rice' },
    ],
    additionalPlaceOfAddress: '12 MG Road, Bengaluru',
};

const onEdit = vi.fn();

const renderPreview = (overrides: Partial<GstAmendmentValues> = {}, isRevocation = false, businessName = 'Peko Pvt Ltd') =>
    render(<AmendmentPreview values={{ ...values, ...overrides }} businessName={businessName} onEdit={onEdit} isRevocation={isRevocation} />);

// PreviewRow renders label then value as sibling Text nodes.
const valueFor = (label: string) => screen.getByText(label).nextElementSibling?.textContent;

describe('AmendmentPreview', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the core amendment details', () => {
        renderPreview();

        expect(screen.getByText('Amendment Details')).toBeInTheDocument();
        expect(valueFor('Business Name')).toBe('Peko Pvt Ltd');
        expect(valueFor('Authorized Person')).toBe('John Doe');
        expect(valueFor('GSTIN Number')).toBe('29ABCDE1234F1Z5');
        expect(valueFor('Amendment Type')).toBe('Business Activity Change, APOB Address Change');
        expect(valueFor('Reason for Amendment')).toBe('Adding a new line of business');
        expect(valueFor('Date')).toBe(new Date().toLocaleDateString('en-GB'));
    });

    it('shows business activity and HSN codes when Business Activity Change is selected', () => {
        renderPreview();

        expect(valueFor('Business Activity')).toBe('Import, Leasing Business');
        expect(valueFor('Top 5 - Goods & Services')).toBe('1001, 1006');
    });

    it('shows the additional place of address when APOB Address Change is selected', () => {
        renderPreview();

        expect(valueFor('Additional Place of Address')).toBe('12 MG Road, Bengaluru');
    });

    it('hides the conditional rows when neither type is selected and it is not a revocation', () => {
        renderPreview({ amendmentTypes: [] });

        expect(screen.queryByText('Business Activity')).not.toBeInTheDocument();
        expect(screen.queryByText('Top 5 - Goods & Services')).not.toBeInTheDocument();
        expect(screen.queryByText('Additional Place of Address')).not.toBeInTheDocument();
        expect(valueFor('Amendment Type')).toBe('—');
    });

    it('always shows the additional place of address for a revocation', () => {
        renderPreview({ amendmentTypes: ['Business Activity Change'] }, true);

        expect(valueFor('Additional Place of Address')).toBe('12 MG Road, Bengaluru');
    });

    it('shows a dash for empty values', () => {
        renderPreview({ authorizedPerson: '', gstin: '', reasonForAmendment: '' }, false, '');

        expect(valueFor('Business Name')).toBe('—');
        expect(valueFor('Authorized Person')).toBe('—');
        expect(valueFor('GSTIN Number')).toBe('—');
        expect(valueFor('Reason for Amendment')).toBe('—');
        expect(valueFor('Verification')).toBe('—');
    });

    it('builds the verification statement from the salutation and authorized person', () => {
        renderPreview();

        expect(valueFor('Verification')).toMatch(/^I, Mr\. John Doe, solemnly affirm and declare/);
    });

    // NOTE: with no salutation the statement keeps a double space ("I,  John Doe") — current behaviour.
    it('keeps the verification statement when the salutation is blank', () => {
        renderPreview({ salutation: '' });

        expect(valueFor('Verification')).toMatch(/^I, {2}John Doe, solemnly/);
    });

    it('calls onEdit with step 0 from the Edit link', () => {
        renderPreview();

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        expect(onEdit).toHaveBeenCalledWith(0);
    });
});
