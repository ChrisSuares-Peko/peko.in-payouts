import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import PendingChangeBanner, {
    pendingChangeText,
    pendingChangeTitle,
} from '../../../../component/postpaid/common/PendingChangeBanner';

describe('pendingChangeTitle', () => {
    it('names what is waiting', () => {
        expect(pendingChangeTitle('settings', '12')).toBe(
            'Settings change #12 is waiting for approval'
        );
        expect(pendingChangeTitle('account', '19')).toBe(
            'Limit change #19 is waiting for approval'
        );
        expect(pendingChangeTitle('engine', '3')).toBe(
            'Publish request #3 is waiting for approval'
        );
        expect(pendingChangeTitle('form', '4')).toBe('Publish request #4 is waiting for approval');
        expect(pendingChangeTitle('application', '31')).toBe(
            'New account limit #31 is waiting for approval'
        );
    });
});

describe('pendingChangeText', () => {
    it('reads summary, sender and date before the lock sentence', () => {
        expect(
            pendingChangeText({
                kind: 'account',
                summary: '₹ 2,50,000.00 → ₹ 3,00,000.00',
                requestedAt: '2026-11-30T03:50:00.000Z',
                isMine: true,
            })
        ).toBe(
            '₹ 2,50,000.00 → ₹ 3,00,000.00, sent by you on 30 Nov 2026, 09:20 AM. You can change the limit again once another admin decides.'
        );
    });

    it('names the other admin, or falls back, when it is not mine', () => {
        expect(
            pendingChangeText({
                kind: 'engine',
                requestedByName: 'Priya Nair',
                requestedAt: '2026-11-30T03:50:00.000Z',
            })
        ).toBe('Sent by Priya Nair on 30 Nov 2026, 09:20 AM. The draft locks until it’s decided.');
        expect(pendingChangeText({ kind: 'form', requestedAt: '2026-11-30T03:50:00.000Z' })).toBe(
            'Sent by another admin on 30 Nov 2026, 09:20 AM. The draft locks until it’s decided.'
        );
    });

    it('keeps only the lock sentence until the backend sends details', () => {
        expect(pendingChangeText({ kind: 'settings' })).toBe('Settings lock until it’s decided.');
        expect(pendingChangeText({ kind: 'application' })).toBe(
            'The decision is with another admin.'
        );
    });
});

describe('PendingChangeBanner', () => {
    it('renders the title, the text and a link to approvals', () => {
        render(
            <MemoryRouter>
                <PendingChangeBanner kind="settings" approvalId="12" />
            </MemoryRouter>
        );
        expect(screen.getByText('Settings change #12 is waiting for approval')).toBeInTheDocument();
        expect(screen.getByText('Settings lock until it’s decided.')).toBeInTheDocument();
        expect(screen.getByText('View in approvals')).toHaveAttribute(
            'href',
            '/system-user/postpaid/approvals'
        );
    });
});
