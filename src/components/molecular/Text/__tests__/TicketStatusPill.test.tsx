import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import TicketStatusPill from '../TicketStatusPill';

const pillOf = (status: string) => {
    render(<TicketStatusPill status={status} />);
    const text = screen.getByText(status);
    return { text, pill: text.closest('.ant-space') as HTMLElement };
};

describe('TicketStatusPill', () => {
    it.each([
        ['PENDING', 'text-yellow-700', 'bg-yellow-100'],
        ['RESOLVED', 'text-green-700', 'bg-green-100'],
        ['REJECTED', 'text-red-700', 'bg-red-100'],
        ['HOLD', 'text-blue-700', 'bg-blue-100'],
    ])('colours %s tickets', (status, textClass, backgroundClass) => {
        const { text, pill } = pillOf(status);

        expect(text).toHaveClass(textClass);
        expect(pill).toHaveClass(backgroundClass);
    });

    it('still shows a status it has no colour for, in grey', () => {
        const { text, pill } = pillOf('REASSIGNED');

        expect(text).toHaveClass('text-gray-700');
        expect(pill).toHaveClass('bg-gray-100');
    });
});
