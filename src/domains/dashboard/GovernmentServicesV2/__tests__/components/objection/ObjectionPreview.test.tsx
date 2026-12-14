import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ObjectionPreview from '../../../components/objection/ObjectionPreview';
import { ObjectionApplicantDetailsValues } from '../../../types';
import { EMPTY_OBJECTION_VALUES } from '../../../utils/objectionForm';

const values: ObjectionApplicantDetailsValues = {
    applicationNumber: '1234567',
    brand: 'Peko',
    trademarkClass: 'Class 9',
    applicationDate: '15-03-2024',
    noticeDate: '01-06-2024',
    applicantName: 'Peko Pvt Ltd',
    applicantAddress: '12 MG Road, Bengaluru',
    salutation: 'Mr.',
    authorizedPerson: 'John Doe',
    objectionSections: ['9(1)(a)', '11(1)'],
    proofAvailable: ['Menu Card', 'Bills'],
};

const onEdit = vi.fn();

describe('ObjectionPreview', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders every value under its label', () => {
        render(<ObjectionPreview values={values} authorizedPersonLabel="John Doe" onEdit={onEdit} />);

        expect(screen.getByText('Application Details')).toBeInTheDocument();
        [
            ['Application Number', '1234567'],
            ['Brand', 'Peko'],
            ['Class', 'Class 9'],
            ['Application Date', '15-03-2024'],
            ['Notice Date', '01-06-2024'],
            ['Applicant Name', 'Peko Pvt Ltd'],
            ['Applicant Address', '12 MG Road, Bengaluru'],
            ['Salutation', 'Mr.'],
            ['Authorized Person', 'John Doe'],
        ].forEach(([label, value]) => {
            expect(screen.getByText(label).nextSibling).toHaveTextContent(value);
        });
    });

    it('shows objection section labels instead of raw values', () => {
        render(<ObjectionPreview values={values} authorizedPersonLabel="John Doe" onEdit={onEdit} />);

        expect(screen.getByText('Section 9(1)(a), Section 11(1)')).toBeInTheDocument();
    });

    it('joins the proof available labels', () => {
        render(<ObjectionPreview values={values} authorizedPersonLabel="John Doe" onEdit={onEdit} />);

        expect(screen.getByText('Menu Card, Bills')).toBeInTheDocument();
    });

    it('falls back to the raw value for unknown options', () => {
        render(
            <ObjectionPreview
                values={{ ...values, objectionSections: ['99(z)'], proofAvailable: ['Other Proof'] }}
                authorizedPersonLabel="John Doe"
                onEdit={onEdit}
            />
        );

        expect(screen.getByText('99(z)')).toBeInTheDocument();
        expect(screen.getByText('Other Proof')).toBeInTheDocument();
    });

    it('uses the authorizedPersonLabel prop rather than the form value', () => {
        render(<ObjectionPreview values={values} authorizedPersonLabel="Jane Smith" onEdit={onEdit} />);

        expect(screen.getByText('Authorized Person').nextSibling).toHaveTextContent('Jane Smith');
    });

    it('shows a dash for empty values', () => {
        render(<ObjectionPreview values={EMPTY_OBJECTION_VALUES} authorizedPersonLabel="" onEdit={onEdit} />);

        expect(screen.getAllByText('—')).toHaveLength(11);
    });

    it('calls onEdit(0) when Edit is clicked', () => {
        render(<ObjectionPreview values={values} authorizedPersonLabel="John Doe" onEdit={onEdit} />);

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        expect(onEdit).toHaveBeenCalledWith(0);
    });
});
