import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { formattedDateTime } from '@utils/dateFormat';

import KybReviewStatus from '../../../components/kybOnboarding/KybReviewStatus';
import { statusOf } from '../../fixtures/kyb';

const SUBMITTED_AT = '2026-12-08T09:15:00.000Z';
const REVIEWED_AT = '2026-12-09T10:30:00.000Z';
const OLDER_REJECTION = '2026-12-01T08:00:00.000Z';

describe('KybReviewStatus', () => {
    it('confirms a submitted application with its reference and submission time', () => {
        render(
            <KybReviewStatus
                status={statusOf({
                    status: 'SUBMITTED',
                    editable: false,
                    kybReference: 'KYB0A1B2C3D4E',
                    submittedAt: SUBMITTED_AT,
                    reviewedAt: OLDER_REJECTION,
                })}
            />
        );

        expect(screen.getByText('KYB Submitted Successfully')).toBeInTheDocument();
        expect(screen.getByText('Submitted')).toBeInTheDocument();
        expect(screen.getByText('KYB0A1B2C3D4E')).toBeInTheDocument();
        expect(screen.getByText(formattedDateTime(new Date(SUBMITTED_AT)))).toBeInTheDocument();
        expect(screen.getByText(/Expected completion:/)).toBeInTheDocument();
        expect(screen.getByText('Within 24 hours')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('shows an application under review as last updated when the review started', () => {
        render(
            <KybReviewStatus
                status={statusOf({
                    status: 'UNDER_REVIEW',
                    editable: false,
                    kybReference: 'KYB0A1B2C3D4E',
                    submittedAt: SUBMITTED_AT,
                    reviewedAt: REVIEWED_AT,
                })}
            />
        );

        expect(screen.getByText('KYB Under Review')).toBeInTheDocument();
        expect(screen.getByText('Under review')).toBeInTheDocument();
        expect(screen.getByText(formattedDateTime(new Date(REVIEWED_AT)))).toBeInTheDocument();
        expect(screen.getByText('Within 24 hours')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('gives the rejection reason and lets the business resubmit', () => {
        const onResubmit = vi.fn();
        render(
            <KybReviewStatus
                status={statusOf({
                    status: 'REJECTED',
                    kybReference: 'KYB0A1B2C3D4E',
                    submittedAt: SUBMITTED_AT,
                    reviewedAt: REVIEWED_AT,
                    rejectionReason: 'The cancelled cheque is not legible.',
                })}
                onResubmit={onResubmit}
            />
        );

        expect(screen.getByText('KYB Verification Failed')).toBeInTheDocument();
        expect(screen.getByText('Rejected')).toBeInTheDocument();
        expect(screen.getByText(formattedDateTime(new Date(REVIEWED_AT)))).toBeInTheDocument();
        expect(
            screen.getByText('Reason: The cancelled cheque is not legible.')
        ).toBeInTheDocument();
        expect(screen.queryByText(/Expected completion:/)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Resubmit KYB' }));

        expect(onResubmit).toHaveBeenCalledTimes(1);
    });

    it('asks for a review of everything when a rejection has no reason', () => {
        render(
            <KybReviewStatus
                status={statusOf({ status: 'REJECTED', rejectionReason: null })}
                onResubmit={vi.fn()}
            />
        );

        expect(
            screen.getByText(
                'Reason: Please review your details and documents, then submit them again.'
            )
        ).toBeInTheDocument();
    });

    it('shows the rejection reason as plain text', () => {
        render(
            <KybReviewStatus
                status={statusOf({ status: 'REJECTED', rejectionReason: '<b>PAN</b> unreadable' })}
                onResubmit={vi.fn()}
            />
        );

        expect(screen.getByText('Reason: <b>PAN</b> unreadable')).toBeInTheDocument();
    });

    it('offers no resubmit action for a rejection it was not given one for', () => {
        render(<KybReviewStatus status={statusOf({ status: 'REJECTED' })} />);

        expect(screen.getByText('KYB Verification Failed')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('shows a dash for a missing reference and an unreadable time', () => {
        render(
            <KybReviewStatus
                status={statusOf({
                    status: 'SUBMITTED',
                    editable: false,
                    kybReference: null,
                    submittedAt: 'not-a-date',
                })}
            />
        );

        expect(screen.getAllByText('—')).toHaveLength(2);
    });
});
