import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PaymentLinkLanding from '../../pages/PaymentLinkLanding';
import type { KybApplicationStatus, KybStatus } from '../../types/kybTypes';

const mocks = vi.hoisted(() => ({
    kyb: {
        status: null as Partial<KybStatus> | null,
        statusLoading: false,
        statusFailed: false,
        fetchStatus: vi.fn(),
    },
}));

vi.mock('../../hooks/useKybOnboarding', () => ({
    useKybOnboarding: () => mocks.kyb,
}));
vi.mock('../../pages/PaymentLink', () => ({
    default: () => <div>payment-links-page</div>,
}));
vi.mock('../../components/kybOnboarding/KybOnboarding', () => ({
    default: ({ status }: { status: KybStatus }) => <div>{`kyb-onboarding:${status.status}`}</div>,
}));

describe('PaymentLinkLanding', () => {
    beforeEach(() => {
        mocks.kyb.status = null;
        mocks.kyb.statusLoading = false;
        mocks.kyb.statusFailed = false;
        mocks.kyb.fetchStatus.mockReset();
    });

    it('loads the verification status and shows only a spinner until it settles', () => {
        mocks.kyb.statusLoading = true;
        render(<PaymentLinkLanding />);

        expect(mocks.kyb.fetchStatus).toHaveBeenCalledTimes(1);
        expect(screen.queryByText(/payment-links-page|kyb-onboarding/)).not.toBeInTheDocument();
    });

    it('opens payment links once the business is verified', () => {
        mocks.kyb.status = { status: 'VERIFIED' };
        render(<PaymentLinkLanding />);

        expect(screen.getByText('payment-links-page')).toBeInTheDocument();
        expect(screen.queryByText(/kyb-onboarding/)).not.toBeInTheDocument();
    });

    it.each<KybApplicationStatus>(['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'REJECTED'])(
        'keeps a business whose verification is %s on the verification screen',
        status => {
            mocks.kyb.status = { status };
            render(<PaymentLinkLanding />);

            expect(screen.getByText(`kyb-onboarding:${status}`)).toBeInTheDocument();
            expect(screen.queryByText('payment-links-page')).not.toBeInTheDocument();
        }
    );

    it('offers a retry instead of opening anything when the status cannot be loaded', () => {
        mocks.kyb.statusFailed = true;
        render(<PaymentLinkLanding />);

        expect(screen.getByText('We could not load your payment links status')).toBeInTheDocument();
        expect(screen.queryByText(/payment-links-page|kyb-onboarding/)).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Try Again'));
        expect(mocks.kyb.fetchStatus).toHaveBeenCalledTimes(2);
    });
});
