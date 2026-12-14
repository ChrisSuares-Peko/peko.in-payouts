import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ExpeditedLivePreview from '../../../components/expeditedTrademark/ExpeditedLivePreview';
import { ExpeditedApplicantDetailsValues } from '../../../types';
import { EMPTY_EXPEDITED_VALUES } from '../../../utils/expeditedTrademarkForm';

const values: ExpeditedApplicantDetailsValues = {
    applicationNumber: '1234567',
    brand: 'Peko',
    trademarkClass: 'Class 9',
    applicationDate: '15-03-2024',
    applicantBusinessId: '555',
    applicantName: 'Peko Pvt Ltd',
    entityType: 'Private Limited',
    salutation: 'Mr.',
    authorizedPerson: 'John Doe',
    applicantAddress: '12 MG Road, Bengaluru',
    declarationReason: 'Urgent product launch',
};

const onEdit = vi.fn();

describe('ExpeditedLivePreview', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders every value under its label', () => {
        render(<ExpeditedLivePreview values={values} onEdit={onEdit} />);

        [
            ['Application Number', '1234567'],
            ['Brand', 'Peko'],
            ['Class', 'Class 9'],
            ['Application Date', '15-03-2024'],
            ['Entity Type', 'Private Limited'],
            ['Applicant Name', 'Peko Pvt Ltd'],
            ['Applicant Address', '12 MG Road, Bengaluru'],
            ['Declaration of Reason', 'Urgent product launch'],
        ].forEach(([label, value]) => {
            expect(screen.getByText(label).nextSibling).toHaveTextContent(value);
        });
    });

    it('builds the verification statement from the authorized person', () => {
        render(<ExpeditedLivePreview values={values} onEdit={onEdit} />);

        expect(screen.getByText('Verification').nextSibling).toHaveTextContent(
            'I, John Doe, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief.'
        );
    });

    it('does not use the applicant name in the verification statement', () => {
        render(<ExpeditedLivePreview values={{ ...values, authorizedPerson: 'Jane Smith' }} onEdit={onEdit} />);

        expect(screen.getByText('Verification').nextSibling).toHaveTextContent('I, Jane Smith,');
        expect(screen.getByText('Verification').nextSibling).not.toHaveTextContent('Peko Pvt Ltd');
    });

    it('shows a dash for every empty value, including verification', () => {
        render(<ExpeditedLivePreview values={EMPTY_EXPEDITED_VALUES} onEdit={onEdit} />);

        expect(screen.getAllByText('—')).toHaveLength(9);
        expect(screen.getByText('Verification').nextSibling).toHaveTextContent('—');
    });

    it('calls onEdit(0) when Edit is clicked', () => {
        render(<ExpeditedLivePreview values={values} onEdit={onEdit} />);

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        expect(onEdit).toHaveBeenCalledWith(0);
    });
});
