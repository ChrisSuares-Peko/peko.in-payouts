import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ProviderCard from '../../../accountingExport/components/connect/ProviderCard';
import { IntegrationStatus, ProviderOverview } from '../../../accountingExport/types';

const provider = (status: IntegrationStatus | null): ProviderOverview => ({
    slug: 'zoho-books',
    name: 'Zoho Books',
    availability: 'AVAILABLE',
    integration: status
        ? {
              id: '1',
              status,
              organizationId: null,
              organizationName: null,
              currencyCode: null,
              isActive: false,
              chartSyncedAt: null,
              lastErrorCode: null,
              lastError: null,
              lastErrorAt: null,
              connectedAt: null,
          }
        : null,
});

const renderCard = (status: IntegrationStatus | null) => {
    const handlers = {
        onConnect: vi.fn(),
        onSelectOrganization: vi.fn(),
        onActivate: vi.fn(),
        onDisconnect: vi.fn(),
    };
    render(<ProviderCard provider={provider(status)} actionLoading={false} {...handlers} />);
    return handlers;
};

beforeEach(() => vi.clearAllMocks());

describe('ProviderCard', () => {
    it.each<IntegrationStatus>(['PENDING_ORG_SELECTION', 'ERROR'])(
        'lets a half-finished %s connection be disconnected from the card',
        status => {
            const handlers = renderCard(status);

            fireEvent.click(screen.getByText('Disconnect').closest('button') as HTMLButtonElement);

            expect(handlers.onDisconnect).toHaveBeenCalledWith('zoho-books');
        }
    );

    it.each<IntegrationStatus | null>([null, 'DISCONNECTED', 'CONNECTED'])(
        'shows no disconnect for a %s card',
        status => {
            renderCard(status);

            expect(screen.queryByText('Disconnect')).toBeNull();
        }
    );
});
