import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import GstReviewStep from '../../../components/steps/GstReviewStep';
import { GstApplicationValues } from '../../../types';
import { EMPTY_GST_VALUES } from '../../../utils/gstForm';

vi.setConfig({ testTimeout: 30000 });

const filled: GstApplicationValues = {
    ...EMPTY_GST_VALUES,
    applicantType: 'Taxpayer',
    businessName: 'Peko Pvt Ltd',
    pan: 'ABCDE1234F',
    mobileNumber: '9876543210',
    email: 'info@peko.com',
    cin: 'U12345KA2020PTC123456',
    doi: '01-01-2020',
    authorizedPersons: [
        {
            key: 'p1',
            salutation: 'Mr.',
            fullName: 'John Doe',
            pan: 'JOHND1234F',
            dob: '01-01-1990',
            mobile: '9876543210',
            email: 'john@x.com',
            relationship: 'Director',
        },
        {
            key: 'p2',
            salutation: '',
            fullName: '',
            pan: '',
            dob: '',
            mobile: '',
            email: '',
            relationship: '',
        },
    ],
    primaryAuthorizedPersonKey: 'p1',
    address: '12 MG Road',
    gstApplyingState: 'Maharashtra',
    district: 'Mumbai',
    pincode: '400001',
    circle: 'Circle 1',
    commissionerate: 'Comm 1',
    division: 'Div 1',
    range: 'Range 1',
    electricityBoard: 'Tata Power',
    caNumber: 'CA-1',
    natureOfBusinessActivity: ['Import', 'Export'],
    registrationUnderRule14A: 'No',
    hsnItems: [{ code: '1001', description: 'Wheat' }],
    sacItems: [{ code: '9983', description: '' }],
    documents: { electricityBill: { docUrl: 'https://x/bill.pdf', fileName: 'bill.pdf' } },
};

const valueOf = (label: string) => screen.getByText(label).nextElementSibling?.textContent;

describe('GstReviewStep', () => {
    it('renders every section with the entered values', () => {
        render(<GstReviewStep values={filled} onEdit={vi.fn()} />);

        ['Applicant Details', 'Authorized Persons', 'Address Details', 'GST Information', 'Documents'].forEach(
            (title) => expect(screen.getByText(title)).toBeInTheDocument()
        );
        expect(valueOf('Applicant Type')).toBe('Taxpayer');
        expect(valueOf('Business Name')).toBe('Peko Pvt Ltd');
        expect(valueOf('CIN / LLPIN')).toBe('U12345KA2020PTC123456');
        expect(valueOf('Date of Incorporation')).toBe('01-01-2020');
        expect(valueOf('Principal Place of Business')).toBe('12 MG Road');
        expect(valueOf('Electricity Board')).toBe('Tata Power');
        expect(valueOf('CA Number')).toBe('CA-1');
        expect(valueOf('Nature of Business Activity')).toBe('Import, Export');
        expect(valueOf('Registration Under Rule 14A')).toBe('No');
        expect(valueOf('Top 5 — Goods & Services')).toBe('1001 — Wheat, 9983');
    });

    it('labels the primary person and falls back for unnamed persons', () => {
        render(<GstReviewStep values={filled} onEdit={vi.fn()} />);

        expect(valueOf('John Doe (Primary)')).toBe('Director · JOHND1234F');
        expect(valueOf('Person 2')).toBe('-- · --');
    });

    it('shows uploaded document names and "Not uploaded" for the rest', () => {
        render(<GstReviewStep values={filled} onEdit={vi.fn()} />);

        expect(valueOf('Electricity Bill')).toBe('bill.pdf');
        expect(valueOf('Telephone Bill')).toBe('Not uploaded');
        expect(screen.getAllByText('Not uploaded')).toHaveLength(6);
    });

    it('hides optional rows and shows a dash for empty values', () => {
        render(<GstReviewStep values={EMPTY_GST_VALUES} onEdit={vi.fn()} />);

        expect(screen.queryByText('CIN / LLPIN')).not.toBeInTheDocument();
        expect(screen.queryByText('Date of Incorporation')).not.toBeInTheDocument();
        expect(screen.queryByText('Electricity Board')).not.toBeInTheDocument();
        expect(screen.queryByText('CA Number')).not.toBeInTheDocument();
        expect(valueOf('Applicant Type')).toBe('—');
        expect(valueOf('Top 5 — Goods & Services')).toBe('—');
    });

    it('calls onEdit with the step index of each section', () => {
        const onEdit = vi.fn();
        render(<GstReviewStep values={filled} onEdit={onEdit} />);

        const editButtons = screen.getAllByRole('button', { name: 'Edit' });
        expect(editButtons).toHaveLength(5);
        editButtons.forEach((button) => fireEvent.click(button));

        expect(onEdit.mock.calls.map(([step]) => step)).toEqual([0, 0, 1, 2, 3]);
    });
});
