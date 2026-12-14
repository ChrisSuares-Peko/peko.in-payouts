import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PaymentMode } from '../../../payments/types/index';
import PaymentSummary from '../../components/PaymentSummary';

const modes = vi.hoisted(() => ({ isPgDown: false }));
const postpaid = vi.hoisted(() => ({ visible: false }));
const cardProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => vi.fn(),
    useAppSelector: (selector: (state: any) => unknown) =>
        selector({
            reducer: {
                payment: {
                    billSummary: [
                        { key: 'Service name', value: 'Electricity' },
                        { key: 'Amount', value: '500.00', isInput: false },
                    ],
                    paymentSummary: [],
                    title: 'Bill Summary',
                    payload: { accessKey: 'bbps_utility_electricity', amount: 500, billerId: 'B1' },
                    url: 'payment/electricity/payment',
                    totalAmount: 500,
                    minimumAmount: 1,
                    maximumAmount: 100000,
                    earningCashbackAmount: 0,
                    isEsimPaymentLoading: false,
                },
                user: { user: { roleName: 'corporate' } },
                auth: { role: 'corporate', id: 1 },
                subscriptions: { services: { userAccessibleServices: ['postpaid'] } },
            },
        }),
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false }) }));
vi.mock('@src/services/surcharge', () => ({ getSurcharge: vi.fn() }));
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => vi.fn() };
});

vi.mock('../../../payments/hooks/usePaymentApi', () => ({
    default: () => ({
        handleCardPaymentRequest: vi.fn(),
        handlePaytmPaymentRequest: vi.fn(),
        handleWalletPaymentRequest: vi.fn(),
        handlePostpaidPaymentRequest: vi.fn(),
        handleCCavenuePaymentRequest: vi.fn(),
        ccavenueUrl: null,
        setCCavenueUrl: vi.fn(),
        isLoading: false,
        isSpinnerLoading: false,
        loadCheckoutScript: vi.fn(),
        couponFormikRef: { current: null },
        couponCode: '',
        setCouponCode: vi.fn(),
        applyCoupon: vi.fn(),
        removeCoupon: vi.fn(),
        isCouponApplied: false,
        selectedPayment: PaymentMode.empty,
        setselectedPayment: vi.fn(),
        isCashbackChecked: false,
        setIsCashbackChecked: vi.fn(),
    }),
}));

vi.mock('../../../payments/hooks/useWalletApi', () => ({
    default: () => ({ walletData: { balance: 0 }, isLoading: false }),
}));

vi.mock('../../../payments/hooks/useGetAllPaymentMode', () => ({
    default: () => ({
        isPgOptionsLoading: false,
        isPgDown: modes.isPgDown,
        getPaymentMethods: vi.fn(),
        availablePgOptions: {
            wallet: { available: !modes.isPgDown, limits: {}, usage: { today: 0, month: 0 } },
            gateway: { available: !modes.isPgDown, limits: {}, usage: { today: 0, month: 0 } },
        },
    }),
}));

vi.mock('../../hooks/usePostpaidCheckout', () => ({
    default: () => ({
        enabled: postpaid.visible,
        visible: postpaid.visible,
        state: 'available',
        eligibility: { state: 'available', available: '1000.00', creditLimit: '5000.00' },
        isSelected: false,
        canPay: false,
        select: vi.fn(),
        refetch: vi.fn(),
        isConfirmOpen: false,
        openConfirm: vi.fn(),
        closeConfirm: vi.fn(),
        confirm: vi.fn(),
        isPaying: false,
    }),
}));

vi.mock('../../../Airline/hooks/useTraceIdTimer', () => ({
    default: () => ({
        searchInitiatedAt: null,
        bookingCompletedAt: null,
        isExpired: false,
        isPaymentExpired: false,
        timeRemaining: 0,
        formatTime: () => '',
        showExpiredModal: false,
        handleGoBack: vi.fn(),
    }),
}));

vi.mock('../../../Hotels/hooks/useHotelBookingTimer', () => ({
    default: () => ({
        searchInitiatedAt: null,
        showTimer: false,
        isExpired: false,
        timeRemaining: 0,
        formatTime: () => '',
    }),
}));

vi.mock('../../components/PaymentHeader', () => ({ default: () => null }));
vi.mock('../../components/PaymentMethodCard', () => ({
    default: (props: Record<string, unknown>) => {
        cardProps.current = props;
        return <div data-testid="payment-methods">{props.postpaidOption as React.ReactNode}</div>;
    },
}));
vi.mock('../../components/postpaid/PostpaidPaymentOption', () => ({
    default: () => <div data-testid="postpaid-option" />,
}));
vi.mock('../../components/postpaid/PostpaidConfirmModal', () => ({ default: () => null }));
vi.mock('../../components/CouponCodeCard', () => ({ default: () => null }));
vi.mock('../../components/PaymentRedirectLoader', () => ({ default: () => null }));
vi.mock('../../../payments/components/CCavenueIframeModal', () => ({ default: () => null }));
vi.mock('../../../Airline/components/SessionExpiredModal', () => ({ default: () => null }));

describe('PaymentSummary: Peko Postpaid as a third payment option', () => {
    beforeEach(() => {
        cardProps.current = null;
    });

    it('keeps Postpaid on offer when the wallet and the gateway are both down', () => {
        modes.isPgDown = true;
        postpaid.visible = true;

        render(<PaymentSummary />);

        expect(screen.getByTestId('postpaid-option')).toBeInTheDocument();
        expect(
            screen.queryByText('No payment methods are available right now.')
        ).not.toBeInTheDocument();
        expect(cardProps.current).toMatchObject({
            showWalletPaymentOptions: false,
            showPluralOption: false,
            showGatewayOption: false,
        });
    });

    it('shows that nothing is available only when Postpaid is off too', () => {
        modes.isPgDown = true;
        postpaid.visible = false;

        render(<PaymentSummary />);

        expect(screen.getByText('No payment methods are available right now.')).toBeInTheDocument();
        expect(screen.queryByTestId('payment-methods')).not.toBeInTheDocument();
    });

    it('lists Postpaid beside the gateway when everything is up', () => {
        modes.isPgDown = false;
        postpaid.visible = true;

        render(<PaymentSummary />);

        expect(screen.getByTestId('postpaid-option')).toBeInTheDocument();
        expect(cardProps.current).toMatchObject({ showGatewayOption: true });
    });
});
