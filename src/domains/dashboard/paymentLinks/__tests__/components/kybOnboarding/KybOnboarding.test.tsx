import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import KybOnboarding from '../../../components/kybOnboarding/KybOnboarding';
import type { KybApplicationStatus, KybForm, KybStatus } from '../../../types/kybTypes';
import {
    COMPLETE_DETAILS,
    EMPTY_DETAILS,
    KYB_FORM,
    kybOf,
    statusOf,
    uploadedOf,
} from '../../fixtures/kyb';

vi.mock('../../../pages/PaymentLinkOnboarding', () => ({
    default: ({ title, onActivate }: { title: string; onActivate: () => void }) => (
        <button type="button" onClick={onActivate}>
            {`activate:${title}`}
        </button>
    ),
}));
vi.mock('../../../components/kybOnboarding/KybReviewStatus', () => ({
    default: ({ status, onResubmit }: { status: KybStatus; onResubmit?: () => void }) =>
        onResubmit ? (
            <button type="button" onClick={onResubmit}>
                {`review:${status.status}:${status.rejectionReason}`}
            </button>
        ) : (
            <div>{`review:${status.status}`}</div>
        ),
}));
vi.mock('../../../components/kybOnboarding/KybWizard', () => ({
    default: ({
        status,
        form,
        onExit,
    }: {
        status: KybStatus;
        form: KybForm;
        onExit: () => void;
    }) => (
        <button type="button" onClick={onExit}>
            {`wizard:${status.status}:${form.steps.length}`}
        </button>
    ),
}));

const spinner = (container: HTMLElement) => container.querySelector('.ant-spin');

const IN_PROGRESS = statusOf({
    businessType: 'PRIVATE_LIMITED',
    details: { ...EMPTY_DETAILS, basicInformation: COMPLETE_DETAILS.basicInformation },
});

describe('KybOnboarding', () => {
    it.each<KybApplicationStatus>(['SUBMITTED', 'UNDER_REVIEW'])(
        'shows the review status without a resubmit action while a %s application is locked',
        status => {
            const kyb = kybOf();
            render(<KybOnboarding status={statusOf({ status, editable: false })} kyb={kyb} />);

            expect(screen.getByText(`review:${status}`)).toBeInTheDocument();
            expect(screen.queryByRole('button')).not.toBeInTheDocument();
            expect(screen.queryByText(/activate:|wizard:/)).not.toBeInTheDocument();
            expect(kyb.fetchForm).not.toHaveBeenCalled();
        }
    );

    it('introduces the service first and loads the form only once the business starts', () => {
        const kyb = kybOf();
        const { container, rerender } = render(<KybOnboarding status={statusOf()} kyb={kyb} />);

        expect(kyb.fetchForm).not.toHaveBeenCalled();

        fireEvent.click(screen.getByText('activate:Payment Links'));

        expect(kyb.fetchForm).toHaveBeenCalledTimes(1);
        expect(spinner(container)).toBeInTheDocument();
        expect(screen.queryByText('activate:Payment Links')).not.toBeInTheDocument();

        rerender(<KybOnboarding status={statusOf()} kyb={{ ...kyb, form: KYB_FORM }} />);

        expect(screen.getByText('wizard:PENDING:4')).toBeInTheDocument();
        expect(kyb.fetchForm).toHaveBeenCalledTimes(1);
    });

    it('goes straight back into the form for a business that has saved a step', () => {
        const kyb = kybOf();
        const { container } = render(<KybOnboarding status={IN_PROGRESS} kyb={kyb} />);

        expect(screen.queryByText('activate:Payment Links')).not.toBeInTheDocument();
        expect(kyb.fetchForm).toHaveBeenCalledTimes(1);
        expect(spinner(container)).toBeInTheDocument();
    });

    it('goes straight back into the form for a business that has uploaded a document', () => {
        render(
            <KybOnboarding
                status={statusOf({
                    businessType: 'INDIVIDUAL',
                    documents: { PaymentLink_Pan_Card: uploadedOf('pan.pdf') },
                })}
                kyb={kybOf({ form: KYB_FORM })}
            />
        );

        expect(screen.getByText('wizard:PENDING:4')).toBeInTheDocument();
    });

    it('returns to the introduction when the business leaves the form', () => {
        render(<KybOnboarding status={IN_PROGRESS} kyb={kybOf({ form: KYB_FORM })} />);

        fireEvent.click(screen.getByText('wizard:PENDING:4'));

        expect(screen.getByText('activate:Payment Links')).toBeInTheDocument();
        expect(screen.queryByText(/wizard:/)).not.toBeInTheDocument();
    });

    it('explains a rejection first and reopens the form when the business resubmits', () => {
        const kyb = kybOf();
        const status = statusOf({
            status: 'REJECTED',
            businessType: 'PRIVATE_LIMITED',
            details: COMPLETE_DETAILS,
            rejectionReason: 'The cancelled cheque is not legible.',
        });
        const { rerender } = render(<KybOnboarding status={status} kyb={kyb} />);

        expect(
            screen.getByText('review:REJECTED:The cancelled cheque is not legible.')
        ).toBeInTheDocument();
        expect(kyb.fetchForm).not.toHaveBeenCalled();

        fireEvent.click(screen.getByText(/^review:REJECTED/));

        expect(kyb.fetchForm).toHaveBeenCalledTimes(1);

        rerender(<KybOnboarding status={status} kyb={{ ...kyb, form: KYB_FORM }} />);

        expect(screen.getByText('wizard:REJECTED:4')).toBeInTheDocument();
    });

    it('shows the rejection again when the business leaves the form without resubmitting', () => {
        render(
            <KybOnboarding
                status={statusOf({ status: 'REJECTED', rejectionReason: 'Blurred PAN.' })}
                kyb={kybOf({ form: KYB_FORM })}
            />
        );

        fireEvent.click(screen.getByText(/^review:REJECTED/));
        fireEvent.click(screen.getByText('wizard:REJECTED:4'));

        expect(screen.getByText('review:REJECTED:Blurred PAN.')).toBeInTheDocument();
    });

    it('does not ask for the form again while it is loading', () => {
        const kyb = kybOf({ formLoading: true });
        const { container } = render(<KybOnboarding status={IN_PROGRESS} kyb={kyb} />);

        expect(kyb.fetchForm).not.toHaveBeenCalled();
        expect(spinner(container)).toBeInTheDocument();
    });

    it('offers a retry instead of retrying on its own when the form cannot be loaded', () => {
        const kyb = kybOf({ formFailed: true });
        render(<KybOnboarding status={IN_PROGRESS} kyb={kyb} />);

        expect(screen.getByText('We could not load the onboarding form')).toBeInTheDocument();
        expect(kyb.fetchForm).not.toHaveBeenCalled();

        fireEvent.click(screen.getByText('Try Again'));

        expect(kyb.fetchForm).toHaveBeenCalledTimes(1);
    });
});
