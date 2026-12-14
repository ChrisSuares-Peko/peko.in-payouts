import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, beforeEach, it, expect, Mock } from 'vitest';

import ManageSubscription from '../../../components/billingHistory/ManageSubscription';
import { useGetActiveSubscription } from '../../../hooks/useGetActiveSubscription';
import { useReActivateBillingApi } from '../../../hooks/useReActivateBilling';
import { useStopBillingApi } from '../../../hooks/useStopBilling';

const mockReactivateBilling = vi.fn();
const mockStopBilling = vi.fn();
const mockRefresh = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => vi.fn(),
    useAppSelector: vi.fn(),
}));

vi.mock('../../../hooks/useGetActiveSubscription', () => ({
    useGetActiveSubscription: vi.fn(),
}));
vi.mock('../../../hooks/useReActivateBilling', () => ({
    useReActivateBillingApi: vi.fn(),
}));
vi.mock('../../../hooks/useStopBilling', () => ({
    useStopBillingApi: vi.fn(),
}));
vi.mock('../../../hooks/useGetDetailsSubscription', () => ({
    useGetDetailsSubscription: () => ({
        packages: [
            {
                id: 7,
                packagePrices: { monthly: 1500, annually: 15000 },
                discount: { monthly: 0, annually: 0 },
            },
        ],
        deduction: null,
        isLoading: false,
    }),
}));
vi.mock('../../../hooks/useGetActiveBotBuilder', () => ({
    useGetActiveBotBuilder: () => ({ data: null, isLoading: false, refresh: vi.fn() }),
}));
vi.mock('../../../hooks/useBotBuilderAmount', () => ({
    useBotBuilderAmount: () => ({ data: { amount: 500, yearlyAmount: 5000 }, isLoading: false }),
}));
vi.mock('../../../hooks/useGetActiveShopifyIntegration', () => ({
    useGetActiveShopifyIntegration: () => ({ data: null, isLoading: false, refresh: vi.fn() }),
}));
vi.mock('../../../hooks/useShopifyIntegrationAmount', () => ({
    useShopifyIntegrationAmount: () => ({
        data: { amount: 300, yearlyAmount: 3000 },
        isLoading: false,
    }),
}));
vi.mock('../../../hooks/useGenerateEmbeddedSignupURL', () => ({
    useGenerateEmbeddedSignupURL: () => ({ generateURL: vi.fn(), isLoading: false }),
}));
vi.mock('../../../hooks/useSubscriptionPayment', () => ({
    default: () => ({ handleSubmission: vi.fn() }),
}));
vi.mock('../../../hooks/useStopBotBuilder', () => ({
    useStopBotBuilderApi: () => ({ stopBotBuilder: vi.fn(), isLoading: false }),
}));
vi.mock('../../../hooks/useStopShopifyIntegration', () => ({
    useStopShopifyIntegrationApi: () => ({ stopShopifyIntegration: vi.fn(), isLoading: false }),
}));
vi.mock('../../../hooks/useBotBuilderPayment', () => ({
    default: () => ({ handleSubmission: vi.fn() }),
}));
vi.mock('../../../hooks/useShopifyIntegrationPayment', () => ({
    default: () => ({ handleSubmission: vi.fn() }),
}));
vi.mock('react-svg', () => ({
    ReactSVG: () => <svg data-testid="react-svg" />,
}));

const baseSubscription = {
    id: 42,
    billingPlan: 'PRO',
    subscriptionAmountPaid: '1500',
    status: 'ACTIVE',
    subscriptionStartDate: '2024-01-01T00:00:00Z',
    subscriptionEndDate: '2099-12-31T23:59:59Z',
    billingType: 'MONTHLY',
    projectId: 'test_project_123',
    subscriptionPaymentRefId: 'PAY-001',
    isCancelled: false,
    isCustom: false,
    package: { id: 7, packageName: 'WhatsApp Pro' },
};

const mockActiveSubscription = (overrides: Record<string, unknown> = {}) =>
    (useGetActiveSubscription as Mock).mockReturnValue({
        data: { activeSubscriptions: { ...baseSubscription, ...overrides } },
        isLoading: false,
        refresh: mockRefresh,
    });

const renderComponent = (setRefresh = vi.fn()) =>
    render(
        <MemoryRouter>
            <ManageSubscription setRefresh={setRefresh} />
        </MemoryRouter>
    );

describe('ManageSubscription Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useReActivateBillingApi as Mock).mockReturnValue({
            reactivateBilling: mockReactivateBilling,
            isLoading: false,
        });
        (useStopBillingApi as Mock).mockReturnValue({
            stopBilling: mockStopBilling,
            isLoading: false,
        });
    });

    it('displays skeleton loader while loading', () => {
        (useGetActiveSubscription as Mock).mockReturnValue({
            data: null,
            isLoading: true,
            refresh: mockRefresh,
        });
        renderComponent();
        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
    });

    it('renders subscription details correctly', () => {
        mockActiveSubscription();
        renderComponent();

        expect(screen.getByText('Whatsapp for Business - Pro')).toBeInTheDocument();
        expect(screen.getByText('₹ 1500.00')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Monthly')).toBeInTheDocument();
    });

    it('shows "Cancel my plan" button for active subscriptions', () => {
        mockActiveSubscription();
        renderComponent();

        expect(screen.getByText(/Cancel my plan/i)).toBeInTheDocument();
        expect(screen.queryByText(/Re Activate plan/i)).not.toBeInTheDocument();
    });

    it('shows "Re Activate plan" button for cancelled subscriptions', () => {
        mockActiveSubscription({ isCancelled: true });
        renderComponent();

        expect(screen.getByText(/Re Activate plan/i)).toBeInTheDocument();
        expect(screen.queryByText(/Cancel my plan/i)).not.toBeInTheDocument();
    });

    it('opens confirmation modal and stops billing on confirm', async () => {
        mockActiveSubscription();
        const setRefresh = vi.fn();
        renderComponent(setRefresh);

        fireEvent.click(screen.getByText(/Cancel my plan/i));

        expect(
            await screen.findByText('Cancel WhatsApp Pro subscription?')
        ).toBeInTheDocument();
        expect(
            screen.getByText(/Cancelling will also remove your add-ons, if any/i)
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Yes, cancel subscription/i }));

        await waitFor(() => expect(mockStopBilling).toHaveBeenCalledWith(42));
        await waitFor(() => expect(setRefresh).toHaveBeenCalledWith(true));
        expect(mockRefresh).toHaveBeenCalled();
    });

    it('calls reactivateBilling when "Re Activate plan" is clicked', async () => {
        mockActiveSubscription({ isCancelled: true });
        const setRefresh = vi.fn();
        renderComponent(setRefresh);

        fireEvent.click(screen.getByText(/Re Activate plan/i));

        await waitFor(() => expect(mockReactivateBilling).toHaveBeenCalledWith(42));
        await waitFor(() => expect(setRefresh).toHaveBeenCalledWith(true));
    });
});
