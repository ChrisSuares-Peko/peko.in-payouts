import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, it, expect, Mock, vi, beforeEach } from 'vitest';

import { paths } from '@src/routes/paths';

import WebSubscription from '../../../components/subscription/WebSubscription';
import { useGetDetailsSubscription } from '../../../hooks/useGetDetailsSubscription';

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: vi.fn(),
    };
});
// Mock API Hook
// ServiceUnavailable renders a react-lottie animation; lottie-web needs a real canvas
// at import time, which jsdom doesn't provide.
vi.mock('react-lottie', () => ({
    default: () => <div data-testid="lottie-animation" />,
}));

vi.mock('../../../hooks/useGetDetailsSubscription', () => ({
    useGetDetailsSubscription: vi.fn(),
}));

describe('WebSubscription Component', () => {
    let mockNavigate: any;
    beforeEach(() => {
        mockNavigate = vi.fn();

        (useNavigate as unknown as any).mockReturnValue(mockNavigate);
    });
    const defaultProps = {
        title: 'Test Subscription',
        serviceKey: '123',
        serviceName: 'Test Service',
        serviceDetails: 'This is a test service description.',
        subDescription: 'Test sub description.',
    };

    it('renders loading state correctly', () => {
        (useGetDetailsSubscription as Mock).mockReturnValue({ data: null, isLoading: true });

        render(
            <MemoryRouter>
                <WebSubscription {...defaultProps} />
            </MemoryRouter>
        );

        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
    });

    it('displays ServiceUnavailable when data is empty', () => {
        (useGetDetailsSubscription as Mock).mockReturnValue({ data: null, isLoading: false });

        render(
            <MemoryRouter>
                <WebSubscription {...defaultProps} />
            </MemoryRouter>
        );

        expect(screen.getByText(/No services found/i)).toBeInTheDocument();
    });

    it('renders subscription details when data is available', () => {
        (useGetDetailsSubscription as Mock).mockReturnValue({
            data: { someKey: 'value' },
            isLoading: false,
        });

        render(
            <MemoryRouter>
                <WebSubscription {...defaultProps} />
            </MemoryRouter>
        );

        expect(screen.getByText('Test Subscription')).toBeInTheDocument();
        expect(screen.getByText('This is a test service description.')).toBeInTheDocument();
        expect(screen.getByText('Test sub description.')).toBeInTheDocument();
    });

    it('tracks and navigates when "Subscribe Now" is clicked', () => {
        (useGetDetailsSubscription as Mock).mockReturnValue({
            data: { someKey: 'value' },
            isLoading: false,
        });

        render(
            <MemoryRouter>
                <WebSubscription {...defaultProps} />
            </MemoryRouter>
        );

        // The click handler reads the global Moengage SDK, which jsdom doesn't define.
        const trackEvent = vi.fn();
        vi.stubGlobal('Moengage', { track_event: trackEvent });

        fireEvent.click(screen.getByRole('button', { name: /subscribe now/i }));

        expect(trackEvent).toHaveBeenCalledWith('whatsapp_subscribe_clicked');
        expect(mockNavigate).toHaveBeenCalledWith(paths.whatsappForBusiness.planDetails);
        vi.unstubAllGlobals();
    });

    it('ensures "Request for demo" link has the correct phone number', () => {
        (useGetDetailsSubscription as Mock).mockReturnValue({
            data: { someKey: 'value' },
            isLoading: false,
        });

        render(
            <MemoryRouter>
                <WebSubscription {...defaultProps} />
            </MemoryRouter>
        );

        const demoLink = screen.getByText(/Request for demo/i).closest('a');
        expect(demoLink).toHaveAttribute('href', 'tel:02248930373');
    });
});
