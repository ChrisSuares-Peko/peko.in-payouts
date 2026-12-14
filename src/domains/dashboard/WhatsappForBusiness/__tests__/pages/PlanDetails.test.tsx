import React from 'react';

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, beforeEach, afterEach, it, expect, Mock } from 'vitest';

import { useGetActiveSubscription } from '../../hooks/useGetActiveSubscription';
import { useGetDetailsSubscription } from '../../hooks/useGetDetailsSubscription';
import useWhatsAppSubscriptionPayment from '../../hooks/useSubscriptionPayment';
import PlanDetails from '../../pages/PlanDetails';
import { PlanMode } from '../../types';

vi.mock('../../hooks/useGetDetailsSubscription', () => ({
    useGetDetailsSubscription: vi.fn(),
}));
vi.mock('../../hooks/useSubscriptionPayment', () => ({
    default: vi.fn(),
}));
vi.mock('../../hooks/useGetActiveSubscription', () => ({
    useGetActiveSubscription: vi.fn(),
}));
vi.mock('../../hooks/useGetActiveBotBuilder', () => ({
    useGetActiveBotBuilder: () => ({ data: null, isLoading: false }),
}));
vi.mock('../../hooks/useBotBuilderAmount', () => ({
    useBotBuilderAmount: () => ({ data: { amount: 499, yearlyAmount: 4999 }, isLoading: false }),
}));
vi.mock('../../hooks/useGetActiveShopifyIntegration', () => ({
    useGetActiveShopifyIntegration: () => ({ data: null, isLoading: false }),
}));
vi.mock('../../hooks/useShopifyIntegrationAmount', () => ({
    useShopifyIntegrationAmount: () => ({ data: null, isLoading: false }),
}));

// price - discount = discounted amount shown on the card
const packages = [
    {
        id: 1,
        packageName: PlanMode.Basic,
        packagePrices: { monthly: 1000, annually: 10000 },
        discount: { monthly: 200, annually: 2000 },
    },
    {
        id: 2,
        packageName: PlanMode.Pro,
        packagePrices: { monthly: 2000, annually: 20000 },
        discount: { monthly: 500, annually: 4000 },
    },
];

const renderPage = () =>
    render(
        <MemoryRouter>
            <PlanDetails />
        </MemoryRouter>
    );

describe('PlanDetails Component', () => {
    let handleSubmissionMock: Mock;
    const trackEvent = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        sessionStorage.clear();
        // Purchase / add-on handlers read the global Moengage SDK, which jsdom doesn't define.
        vi.stubGlobal('Moengage', { track_event: trackEvent });

        handleSubmissionMock = vi.fn().mockResolvedValue(undefined);
        (useWhatsAppSubscriptionPayment as Mock).mockReturnValue({
            handleSubmission: handleSubmissionMock,
        });
        (useGetDetailsSubscription as Mock).mockReturnValue({
            packages,
            deduction: null,
            isLoading: false,
        });
        (useGetActiveSubscription as Mock).mockReturnValue({ data: null, isLoading: false });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('shows a skeleton while plans are loading', () => {
        (useGetDetailsSubscription as Mock).mockReturnValue({
            packages: undefined,
            deduction: null,
            isLoading: true,
        });

        renderPage();

        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
    });

    it('renders correctly with the initial state', () => {
        renderPage();

        expect(screen.getByText(/Choose the perfect plan for your business/i)).toBeInTheDocument();
        expect(screen.getByText('Basic')).toBeInTheDocument();
        expect(screen.getByText('Pro')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Purchase Now/i })).toBeInTheDocument();
    });

    it('displays monthly discounted amounts by default', () => {
        renderPage();

        expect(screen.getByText('800')).toBeInTheDocument(); // Basic: 1000 - 200
        expect(screen.getByText('1,500')).toBeInTheDocument(); // Pro: 2000 - 500
        expect(screen.getAllByText('/month')).toHaveLength(2);
    });

    it('updates the prices when switching to annual billing', () => {
        renderPage();

        fireEvent.click(screen.getByText(/^Annually/i));

        expect(screen.getByText('8,000')).toBeInTheDocument(); // Basic: 10000 - 2000
        expect(screen.getByText('16,000')).toBeInTheDocument(); // Pro: 20000 - 4000
        expect(screen.getAllByText('/year')).toHaveLength(2);
    });

    it('purchases the default (Basic, monthly) plan', async () => {
        renderPage();

        fireEvent.click(screen.getByRole('button', { name: /Purchase Now/i }));

        await waitFor(() => expect(handleSubmissionMock).toHaveBeenCalledTimes(1));
        expect(handleSubmissionMock).toHaveBeenCalledWith(
            PlanMode.Basic,
            'monthly',
            1,
            800,
            0,
            undefined,
            null,
            false,
            0
        );
        expect(trackEvent).toHaveBeenCalledWith('basic_plan_purchase_clicked', {
            plan_price: 800,
        });
        expect(JSON.parse(sessionStorage.getItem('PurchaseUrl')!)).toMatchObject({
            service: 'WhatsApp For Business',
        });
    });

    it('purchases the Pro plan with the bot builder add-on when selected', async () => {
        renderPage();

        fireEvent.click(screen.getByText('Pro'));
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: /Purchase Now/i }));

        await waitFor(() => expect(handleSubmissionMock).toHaveBeenCalledTimes(1));
        expect(handleSubmissionMock).toHaveBeenCalledWith(
            PlanMode.Pro,
            'monthly',
            2,
            1500,
            499,
            undefined,
            null,
            false,
            0
        );
    });

    it('blocks downgrading to monthly for an annual subscriber', () => {
        (useGetActiveSubscription as Mock).mockReturnValue({
            data: { activeSubscriptions: { billingType: 'ANNUALLY', billingPlan: 'BASIC' } },
            isLoading: false,
        });

        renderPage();

        expect(screen.getByText('Downgrade option is not available.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Purchase Now/i })).not.toBeInTheDocument();
    });
});
