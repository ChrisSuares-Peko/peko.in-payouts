import { render, screen } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import AnalyticsPage from '../AnalyticsPage';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

vi.mock('@src/domains/failed/pages/ServiceUnavailable', () => ({
    default: () => <div>Service unavailable</div>,
}));

const mockServices = (services: unknown, servicesLoadFailed = false) => {
    const state = { reducer: { services: { services, servicesLoadFailed } } };
    (useAppSelector as Mock).mockImplementation((selector: (s: typeof state) => unknown) =>
        selector(state)
    );
};

const granted = (pages: Record<string, boolean>) => ({
    data: [
        {
            serviceCategory: 'Business analytics',
            hasAccess: true,
            services: [
                {
                    category: 'General',
                    hasAccess: true,
                    services: Object.entries(pages).map(([service, hasAccess]) => ({
                        service,
                        hasAccess,
                    })),
                },
            ],
        },
    ],
});

const renderPage = () =>
    render(
        <AnalyticsPage page="customers">
            <div>customers content</div>
        </AnalyticsPage>
    );

describe('AnalyticsPage', () => {
    beforeEach(() => vi.clearAllMocks());

    it('shows the page title and content when the role has the page', () => {
        mockServices(granted({ 'Customers Analytics': true }));
        renderPage();

        expect(screen.getByRole('heading', { name: 'Customers Analytics' })).toBeInTheDocument();
        expect(screen.getByText('customers content')).toBeInTheDocument();
    });

    it('shows service unavailable when the role lacks the page, without rendering it', () => {
        mockServices(granted({ 'Growth Analytics': true, 'Customers Analytics': false }));
        renderPage();

        expect(screen.getByText('Service unavailable')).toBeInTheDocument();
        expect(screen.queryByText('customers content')).not.toBeInTheDocument();
    });

    it('waits for permissions instead of flashing service unavailable', () => {
        mockServices(null);
        renderPage();

        expect(screen.queryByText('Service unavailable')).not.toBeInTheDocument();
        expect(screen.queryByText('customers content')).not.toBeInTheDocument();
    });

    it('fails closed when permissions could not be loaded', () => {
        mockServices(null, true);
        renderPage();

        expect(screen.getByText('Service unavailable')).toBeInTheDocument();
    });
});
