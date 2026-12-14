import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import OnboardingRequiredModal from '../../../components/onboarding/OnboardingRequiredModal';

const navigateMock = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigateMock }));
vi.mock('@src/routes/paths', () => ({ paths: { dashboard: { paymentLinks: '/payment-links' } } }));

describe('OnboardingRequiredModal', () => {
    beforeEach(() => vi.clearAllMocks());

    it.each([null, 'PENDING', 'REJECTED'] as const)(
        'asks the user to complete onboarding when the verification status is %s',
        kybStatus => {
            render(<OnboardingRequiredModal open onClose={vi.fn()} kybStatus={kybStatus} />);
            expect(screen.getByText('Onboarding required')).toBeInTheDocument();
            fireEvent.click(screen.getByText('Go to Onboarding'));
            expect(navigateMock).toHaveBeenCalledWith('/payment-links');
        }
    );

    it.each(['SUBMITTED', 'UNDER_REVIEW'] as const)(
        'says activation is under review when the verification status is %s',
        kybStatus => {
            render(<OnboardingRequiredModal open onClose={vi.fn()} kybStatus={kybStatus} />);
            expect(screen.getByText('Activation under review')).toBeInTheDocument();
            expect(screen.getByText('View Status')).toBeInTheDocument();
            expect(screen.queryByText('Onboarding required')).not.toBeInTheDocument();
        }
    );

    it('calls onClose from the dismiss button', () => {
        const onClose = vi.fn();
        render(<OnboardingRequiredModal open onClose={onClose} kybStatus={null} />);
        fireEvent.click(screen.getByText('Cancel'));
        expect(onClose).toHaveBeenCalled();
    });
});
