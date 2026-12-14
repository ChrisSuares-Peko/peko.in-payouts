import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CancelAndBack from '../../components/CancelAndBack';

const mocks = vi.hoisted(() => ({
    dispatch: vi.fn(),
    navigate: vi.fn(),
    payment: { current: {} as Record<string, unknown> },
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mocks.dispatch,
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { payment: mocks.payment.current } }),
}));

vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.navigate }));

describe('CancelAndBack', () => {
    beforeEach(() => {
        vi.spyOn(window.history, 'back').mockImplementation(() => {});
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.clearAllMocks();
        vi.useRealTimers();
    });

    it('returns to the service page with the state it was given, so the page can resume where the user left off', () => {
        mocks.payment.current = {
            navigatePath: '/mobile-recharge-&-bills/prepaid',
            navigateState: { phoneNo: '8820490416', amount: '26' },
        };
        render(<CancelAndBack />);

        fireEvent.click(screen.getByText('Cancel and go back'));

        expect(mocks.navigate).toHaveBeenCalledWith('/mobile-recharge-&-bills/prepaid', {
            state: { phoneNo: '8820490416', amount: '26' },
        });
        expect(window.history.back).not.toHaveBeenCalled();
    });

    it('still navigates when a service set no return state', () => {
        mocks.payment.current = { navigatePath: '/utility-payments/electricity' };
        render(<CancelAndBack />);

        fireEvent.click(screen.getByText('Cancel and go back'));

        expect(mocks.navigate).toHaveBeenCalledWith('/utility-payments/electricity', {
            state: undefined,
        });
    });

    it('falls back to browser history and clears the payment when no service page is known', () => {
        mocks.payment.current = { navigatePath: 'dashboard' };
        render(<CancelAndBack />);

        fireEvent.click(screen.getByText('Cancel and go back'));
        vi.runAllTimers();

        expect(window.history.back).toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(mocks.dispatch).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'payment/resetPaymentData' })
        );
    });
});
