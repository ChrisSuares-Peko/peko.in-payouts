import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ConnectionCard from '../../../accountingExport/components/workspace/ConnectionCard';
import { ProviderOverview } from '../../../accountingExport/types';

const provider = (
    lastErrorCode: ProviderOverview['integration'] extends infer T
        ? T extends { lastErrorCode: infer C }
            ? C
            : never
        : never = null
): ProviderOverview => ({
    slug: 'zoho-books',
    name: 'Zoho Books',
    availability: 'AVAILABLE',
    integration: {
        id: 'int-1',
        status: 'CONNECTED',
        organizationId: 'org',
        organizationName: 'Naav Innovations (P) Limited',
        currencyCode: 'INR',
        isActive: true,
        chartSyncedAt: new Date().toISOString(),
        lastErrorCode,
        lastError: null,
        lastErrorAt: null,
        connectedAt: null,
    },
});

const renderCard = (overrides: Partial<React.ComponentProps<typeof ConnectionCard>> = {}) => {
    const props = {
        provider: provider(),
        switching: false,
        rateLimited: false,
        syncing: false,
        exporting: false,
        isFull: false,
        selectedCount: 0,
        exportDisabledReason: 'Select at least one transaction',
        onManage: vi.fn(),
        onSync: vi.fn(),
        onToggleFull: vi.fn(),
        onExport: vi.fn(),
        ...overrides,
    };
    render(<ConnectionCard {...props} />);
    return props;
};

describe('ConnectionCard', () => {
    it('keeps Sync chart enabled and shows the organisation', () => {
        const props = renderCard();

        expect(screen.getByText(/Naav Innovations/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Sync chart/ }));
        expect(props.onSync).toHaveBeenCalled();
        expect(screen.queryByText(/API limit reached/)).toBeNull();
    });

    it('shows the Zoho limit notice only when the connector reported one', () => {
        renderCard({ provider: provider('RATE_LIMIT'), rateLimited: true });

        expect(
            screen.getByText('Zoho Books API limit reached for this organisation')
        ).toBeInTheDocument();
    });

    it('disables export without a selection and enables it with one', () => {
        renderCard({ selectedCount: 0 });
        expect(screen.getByRole('button', { name: /Export selected \(0\)/ })).toBeDisabled();

        const props = renderCard({ selectedCount: 2, exportDisabledReason: null });
        const button = screen.getByRole('button', { name: /Export selected \(2\)/ });
        expect(button).toBeEnabled();
        fireEvent.click(button);
        expect(props.onExport).toHaveBeenCalled();
    });
});
