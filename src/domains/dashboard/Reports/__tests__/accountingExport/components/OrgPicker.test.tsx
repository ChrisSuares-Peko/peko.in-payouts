import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import OrgPicker from '../../../accountingExport/components/common/OrgPicker';

const button = (text: string) => screen.getByText(text).closest('button') as HTMLButtonElement;

const renderPicker = (overrides: Partial<React.ComponentProps<typeof OrgPicker>> = {}) => {
    const props = {
        providerName: 'Zoho Books',
        organizations: [],
        isLoading: false,
        confirming: false,
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
        onReconnect: vi.fn(),
        onDisconnect: vi.fn(),
        ...overrides,
    };
    render(<OrgPicker {...props} />);
    return props;
};

beforeEach(() => vi.clearAllMocks());

describe('OrgPicker', () => {
    it('offers to sign in again or disconnect when the login has no organisation', () => {
        const props = renderPicker();

        expect(screen.getByText(/no Zoho Books organisation/i)).toBeInTheDocument();
        expect(screen.queryByText(/can see more than one organisation/i)).toBeNull();
        expect(screen.queryByText('Connect')).toBeNull();

        fireEvent.click(button('Sign in again'));
        expect(props.onReconnect).toHaveBeenCalled();

        fireEvent.click(button('Disconnect'));
        expect(props.onDisconnect).toHaveBeenCalled();
    });

    it('keeps the organisation choice when there is something to choose', () => {
        const props = renderPicker({
            organizations: [
                { organizationId: 'a', organizationName: 'Acme India', currencyCode: 'INR' },
                { organizationId: 'b', organizationName: 'Acme Labs', currencyCode: 'INR' },
            ],
        });

        expect(screen.getByText(/can see more than one organisation/i)).toBeInTheDocument();
        expect(screen.queryByText('Sign in again')).toBeNull();

        fireEvent.click(screen.getByText('Acme Labs'));
        fireEvent.click(button('Connect Acme Labs'));
        expect(props.onConfirm).toHaveBeenCalledWith('b');
    });

    it('waits while the organisations load and works without the recovery actions', () => {
        renderPicker({ isLoading: true });
        expect(screen.queryByText(/no Zoho Books organisation/i)).toBeNull();
    });

    it('falls back to a disabled connect when no recovery action is wired', () => {
        renderPicker({ onReconnect: undefined, onDisconnect: undefined });

        expect(screen.getByText(/no Zoho Books organisation/i)).toBeInTheDocument();
        expect(button('Connect')).toBeDisabled();
        expect(screen.queryByText('Disconnect')).toBeNull();
    });
});
