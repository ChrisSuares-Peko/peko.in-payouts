import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { vi, describe, beforeEach, afterEach, it, expect, Mock } from 'vitest';

import { paths } from '@src/routes/paths';

import { useGenerateEmbeddedSignupURL } from '../../hooks/useGenerateEmbeddedSignupURL';
import GetAllProjects from '../../hooks/useGetProjects';
import PaymentSuccess from '../../pages/PaymentSuccessPage';

// lottie-web needs a real canvas at import time, which jsdom doesn't provide.
vi.mock('react-lottie', () => ({
    default: () => <div data-testid="lottie-animation" />,
}));

vi.mock('@src/hooks/useUserInfo', () => ({
    default: vi.fn(),
}));

vi.mock('../../hooks/useGenerateEmbeddedSignupURL', () => ({
    useGenerateEmbeddedSignupURL: vi.fn(),
}));

vi.mock('../../hooks/useGetProjects', () => ({
    default: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: vi.fn() };
});

const mockNavigate = vi.fn();
const mockGenerateURL = vi.fn();

const renderPage = () =>
    render(
        <MemoryRouter>
            <PaymentSuccess />
        </MemoryRouter>
    );

describe('PaymentSuccess Page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        sessionStorage.clear();
        (useNavigate as Mock).mockReturnValue(mockNavigate);
        (useGenerateEmbeddedSignupURL as Mock).mockReturnValue({
            generateURL: mockGenerateURL,
            isLoading: false,
        });
        (GetAllProjects as Mock).mockReturnValue({
            projectData: [{ id: 'project-123', credit: 500, is_whatsapp_verified: false }],
            isLoading: false,
        });
        // The purchase flow writes this single-use token before redirecting here.
        sessionStorage.setItem(
            'PurchaseUrl',
            JSON.stringify({ url: '/more-services/whatsApp-for-business' })
        );
    });

    afterEach(() => {
        sessionStorage.clear();
    });

    it('should render PaymentSuccess message', () => {
        renderPage();

        expect(
            screen.getByText('You have successfully purchased WhatsApp for Business plan')
        ).toBeInTheDocument();
        expect(screen.getByTestId('lottie-animation')).toBeInTheDocument();
    });

    it('should consume the PurchaseUrl token after rendering', () => {
        renderPage();

        expect(sessionStorage.getItem('PurchaseUrl')).toBeNull();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('should display the verify button when the account is not verified', () => {
        renderPage();

        expect(
            screen.getByRole('button', { name: 'Verify your WhatsApp for Business Account' })
        ).toBeInTheDocument();
    });

    it('should hide the verify button when the account is already verified', () => {
        (GetAllProjects as Mock).mockReturnValue({
            projectData: [{ id: 'project-123', credit: 500, is_whatsapp_verified: true }],
            isLoading: false,
        });

        renderPage();

        expect(
            screen.queryByRole('button', { name: 'Verify your WhatsApp for Business Account' })
        ).not.toBeInTheDocument();
    });

    it('should generate the signup URL and open it when clicking verify', async () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        mockGenerateURL.mockResolvedValue({ embeddedSignupURL: 'https://test-url.com' });

        renderPage();

        fireEvent.click(
            screen.getByRole('button', { name: 'Verify your WhatsApp for Business Account' })
        );

        await waitFor(() => expect(mockGenerateURL).toHaveBeenCalledWith('project-123'));
        await waitFor(() =>
            expect(openSpy).toHaveBeenCalledWith('https://test-url.com', '_blank')
        );
        openSpy.mockRestore();
    });

    it('should link "Go to WhatsApp for Business" to the URL from the token', () => {
        renderPage();

        const link = screen.getByText('Go to WhatsApp for Business').closest('a');
        expect(link).toHaveAttribute('href', '/more-services/whatsApp-for-business');
    });

    it('should redirect away and not show success without a PurchaseUrl token', () => {
        sessionStorage.clear();

        renderPage();

        expect(
            screen.queryByText('You have successfully purchased WhatsApp for Business plan')
        ).not.toBeInTheDocument();
        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(mockNavigate).toHaveBeenCalledWith(paths.dashboard.whatsappForBusiness, {
            replace: true,
        });
    });
});
