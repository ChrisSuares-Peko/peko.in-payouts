import React, { ReactNode, Suspense } from 'react';

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, beforeEach, test, expect, vi, Mock } from 'vitest';

import { formattedDateOnly } from '@utils/dateFormat';

import { initializeBundledWhatsAppProject } from '../../api';
import { useGenerateEmbeddedSignupURL } from '../../hooks/useGenerateEmbeddedSignupURL';
import { useGetActiveSubscription } from '../../hooks/useGetActiveSubscription';
import GetAllProjects from '../../hooks/useGetProjects';
import useSsoLogin from '../../hooks/useSSOLogin';
import useWccPayment from '../../hooks/useWccPayment';
import LandingPage from '../../pages/LandingPage';

// Top-up controls are disabled unless ENV === 'production'.
vi.mock('@src/config-global', async importActual => ({
    ...(await importActual<typeof import('@src/config-global')>()),
    ENV: 'production',
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(selector => selector({ reducer: { auth: { role: 'admin', id: 7 } } })),
}));

vi.mock('../../api', () => ({
    initializeBundledWhatsAppProject: vi.fn(),
}));

vi.mock('../../hooks/useSSOLogin', () => ({
    default: vi.fn(),
}));
vi.mock('../../hooks/useGenerateEmbeddedSignupURL', () => ({
    useGenerateEmbeddedSignupURL: vi.fn(),
}));
vi.mock('../../hooks/useWccPayment', () => ({
    default: vi.fn(),
}));
vi.mock('../../hooks/useGetProjects', () => ({
    default: vi.fn(),
}));
vi.mock('../../hooks/useGetActiveSubscription', () => ({
    useGetActiveSubscription: vi.fn(),
}));
vi.mock('../../hooks/useWhatsappDetails', () => ({
    default: () => ({ subscriptionDetails: null }),
}));

// Layout pieces with their own data hooks — not under test here.
vi.mock('../../components/whatsappRenewal/RenewalOverlay', () => ({
    default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('../../components/ConversationCharges', () => ({
    default: () => <div data-testid="conversation-charges" />,
}));
vi.mock('../../components/DashFooter', () => ({
    default: () => <div data-testid="dash-footer" />,
}));
vi.mock('../../components/Features', () => ({
    default: ({ description }: { description: string }) => <div>{description}</div>,
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: vi.fn(),
    };
});

const renderPage = () =>
    render(
        <MemoryRouter>
            <Suspense fallback={null}>
                <LandingPage />
            </Suspense>
        </MemoryRouter>
    );

const verifiedProject = {
    id: '123',
    status: 'active',
    credit: 500,
    plan_renewal_on: '2025-02-12',
    is_whatsapp_verified: true,
};

describe('LandingPage Component', () => {
    const mockNavigate = vi.fn();
    const handleSsoLogin = vi.fn();
    const generateURLMock = vi.fn();
    const handleSubmissionMock = vi.fn();
    const refreshActiveSubscription = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as Mock).mockReturnValue(mockNavigate);
        (useSsoLogin as Mock).mockReturnValue({ handleSsoLogin, isLoading: false });
        (useGenerateEmbeddedSignupURL as Mock).mockReturnValue({
            generateURL: generateURLMock,
            isLoading: false,
        });
        (useWccPayment as Mock).mockReturnValue({ handleSubmission: handleSubmissionMock });
        (useGetActiveSubscription as Mock).mockReturnValue({
            data: { activeSubscriptions: { billingPlan: 'PRO', status: 'ACTIVE' } },
            refresh: refreshActiveSubscription,
        });
        (GetAllProjects as Mock).mockReturnValue({
            isLoading: false,
            projectData: [verifiedProject],
        });
    });

    test('renders skeleton loader when loading', async () => {
        (GetAllProjects as Mock).mockReturnValue({ isLoading: true });

        renderPage();

        // The lazy DashFooter suspends the first paint, so wait for the page to appear.
        await waitFor(() => expect(document.querySelector('.ant-skeleton')).toBeInTheDocument());
        expect(screen.queryByText('Your subscription details')).not.toBeInTheDocument();
    });

    test('renders heading and subscription details', async () => {
        renderPage();

        expect(await screen.findByText('WhatsApp for Business')).toBeInTheDocument();
        expect(screen.getByText('Pro')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('WABA Verified')).toBeInTheDocument();
        expect(screen.getByText(/Balance:/)).toHaveTextContent('Balance: 500.00 USD');
        expect(
            screen.getByText(`Expires on ${formattedDateOnly(new Date('2025-02-12'))}`)
        ).toBeInTheDocument();
    });

    test('calls generateURL when "Verify Now" is clicked for an unverified account', async () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        generateURLMock.mockResolvedValue({ embeddedSignupURL: 'https://example.com' });
        (GetAllProjects as Mock).mockReturnValue({
            isLoading: false,
            projectData: [{ id: '123', is_whatsapp_verified: false }],
        });

        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: /Verify Now/i }));

        await waitFor(() => expect(generateURLMock).toHaveBeenCalledWith('123'));
        await waitFor(() => expect(openSpy).toHaveBeenCalledWith('https://example.com', '_blank'));
        openSpy.mockRestore();
    });

    test('updates amount input field correctly', async () => {
        renderPage();

        const inputField = await screen.findByPlaceholderText(/Please enter amount/i);
        fireEvent.change(inputField, { target: { value: '200' } });

        expect((inputField as HTMLInputElement).value).toBe('200');
    });

    test('does not update amount field for invalid values', async () => {
        renderPage();

        const inputField = await screen.findByPlaceholderText(/Please enter amount/i);
        fireEvent.change(inputField, { target: { value: 'abc' } });

        expect((inputField as HTMLInputElement).value).toBe('');
    });

    test('predefined amount buttons update the input field', async () => {
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: '₹ 100' }));

        const inputField = screen.getByPlaceholderText(/Please enter amount/i);
        expect((inputField as HTMLInputElement).value).toBe('100');
    });

    test('handles form submission correctly', async () => {
        renderPage();

        const inputField = await screen.findByPlaceholderText(/Please enter amount/i);
        fireEvent.change(inputField, { target: { value: '500' } });
        fireEvent.click(screen.getByRole('button', { name: /Top-Up Now/i }));

        await waitFor(() => expect(handleSubmissionMock).toHaveBeenCalledWith('500', '123'));
    });

    test('navigates to subscription page on clicking Manage Subscription', async () => {
        renderPage();

        fireEvent.click(await screen.findByText(/Manage Subscription/i));

        expect(mockNavigate).toHaveBeenCalledWith('subscription');
    });

    test('opens the WhatsApp dashboard via SSO when clicking the dashboard tile', async () => {
        renderPage();

        fireEvent.click(await screen.findByText('Go to WhatsApp for Business Dashboard'));

        expect(handleSsoLogin).toHaveBeenCalled();
    });

    test('initialises a bundled project when the active subscription is PENDING', async () => {
        (initializeBundledWhatsAppProject as Mock).mockResolvedValue({ initialized: true });
        (useGetActiveSubscription as Mock).mockReturnValue({
            data: { activeSubscriptions: { billingPlan: 'BASIC', projectId: 'PENDING' } },
            refresh: refreshActiveSubscription,
        });

        renderPage();

        await waitFor(() =>
            expect(initializeBundledWhatsAppProject).toHaveBeenCalledWith({
                userId: 7,
                userType: 'admin',
            })
        );
        await waitFor(() => expect(refreshActiveSubscription).toHaveBeenCalled());
    });

    test('skips bundled init when the project already exists', async () => {
        renderPage();

        await screen.findByText('WhatsApp for Business');
        expect(initializeBundledWhatsAppProject).not.toHaveBeenCalled();
    });
});
