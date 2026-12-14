import '@testing-library/jest-dom/vitest';
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { completePGPayment, getTransactionDetails } from '../../api';
import PaymentPending from '../../pages/PaymentPending';

const navigate = vi.fn();
const location = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));

const FakePusher = vi.hoisted(
    () =>
        function Pusher() {
            return {
                subscribe: () => ({ bind: () => undefined, unbind: () => undefined }),
                unsubscribe: () => undefined,
                disconnect: () => undefined,
            };
        }
);

vi.mock('pusher-js', () => ({ default: FakePusher }));
vi.mock('react-svg', () => ({ ReactSVG: () => null }));
vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({ reducer: { auth: { id: 7, role: 'corporate' } } }),
}));
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => navigate,
        useLocation: () => location,
        Link: () => null,
    };
});
vi.mock('../../api', () => ({ completePGPayment: vi.fn(), getTransactionDetails: vi.fn() }));

describe('PaymentPending for a Postpaid payment', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        location.state = {
            paymentMode: 'POSTPAID',
            corporateTxnId: 9,
            successUrl: '/payments/payment-success',
        };
    });

    it('checks the order instead of the card gateway and opens the success page once it lands', async () => {
        (getTransactionDetails as Mock).mockResolvedValue({ status: 'SUCCESS' });

        render(<PaymentPending />);

        await waitFor(() =>
            expect(navigate).toHaveBeenCalledWith(
                '/payments/payment-success?status=success&transactionId=9'
            )
        );
        expect(getTransactionDetails).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            transactionId: '9',
        });
        expect(completePGPayment).not.toHaveBeenCalled();
    });

    it('opens the failure page when the order failed or was refunded', async () => {
        (getTransactionDetails as Mock).mockResolvedValue({ status: 'REFUNDED' });

        render(<PaymentPending />);

        await waitFor(() => expect(navigate).toHaveBeenCalledWith('/payments/payment-failure'));
    });
});
