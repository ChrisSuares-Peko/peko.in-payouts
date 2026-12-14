import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PaymentLinkTypePickerModal from '../../components/PaymentLinkTypePickerModal';
import type { PaymentLinkType } from '../../types/paymentLinkTypes';

const renderPicker = () => {
    const onClose = vi.fn();
    const onPick = vi.fn();
    const view = render(<PaymentLinkTypePickerModal open onClose={onClose} onPick={onPick} />);
    return { ...view, onClose, onPick };
};

const standardOption = () => screen.getByRole('radio', { name: /Standard Payment Link/ });
const upiOption = () => screen.getByRole('radio', { name: /UPI Payment Link/ });
const createNowButton = () => screen.getByRole('button', { name: 'Create Now' });

describe('PaymentLinkTypePickerModal', () => {
    it('offers both link types, focusable and enabled, with Standard selected by default', () => {
        renderPicker();

        expect(screen.getByText('Pick a Payment Link Type')).toBeInTheDocument();
        [standardOption(), upiOption()].forEach(option => {
            expect(option).toHaveAttribute('tabindex', '0');
            expect(option).not.toHaveAttribute('aria-disabled');
        });
        expect(standardOption()).toHaveAttribute('aria-checked', 'true');
        expect(upiOption()).toHaveAttribute('aria-checked', 'false');
        expect(screen.queryByText('Coming soon')).not.toBeInTheDocument();
        expect(createNowButton()).toBeEnabled();
    });

    it('creates a standard link when confirmed without changing the selection', () => {
        const { onPick } = renderPicker();

        fireEvent.click(createNowButton());

        expect(onPick).toHaveBeenCalledWith('standard');
    });

    it.each<[PaymentLinkType, () => HTMLElement]>([
        ['standard', standardOption],
        ['upi', upiOption],
    ])('hands the %s type to onPick once it is selected and confirmed', (type, option) => {
        const { onPick } = renderPicker();

        fireEvent.click(option());

        expect(option()).toHaveAttribute('aria-checked', 'true');
        expect(createNowButton()).toBeEnabled();
        fireEvent.click(createNowButton());
        expect(onPick).toHaveBeenCalledWith(type);
    });

    it('moves the selection when the other type is clicked', () => {
        renderPicker();

        fireEvent.click(upiOption());

        expect(standardOption()).toHaveAttribute('aria-checked', 'false');
        expect(upiOption()).toHaveAttribute('aria-checked', 'true');

        fireEvent.click(standardOption());

        expect(standardOption()).toHaveAttribute('aria-checked', 'true');
        expect(upiOption()).toHaveAttribute('aria-checked', 'false');
    });

    it.each(['Enter', ' '])('selects a type from the keyboard with %j', key => {
        renderPicker();

        fireEvent.keyDown(upiOption(), { key });

        expect(upiOption()).toHaveAttribute('aria-checked', 'true');
        expect(standardOption()).toHaveAttribute('aria-checked', 'false');
    });

    it('ignores other keys on an option', () => {
        renderPicker();

        fireEvent.keyDown(upiOption(), { key: 'Tab' });

        expect(upiOption()).toHaveAttribute('aria-checked', 'false');
        expect(standardOption()).toHaveAttribute('aria-checked', 'true');
    });

    it('goes back to Standard when closed with Back to Dashboard', () => {
        const { onClose, onPick, rerender } = renderPicker();

        fireEvent.click(upiOption());
        fireEvent.click(screen.getByRole('button', { name: 'Back to Dashboard' }));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onPick).not.toHaveBeenCalled();
        rerender(<PaymentLinkTypePickerModal open={false} onClose={onClose} onPick={onPick} />);
        rerender(<PaymentLinkTypePickerModal open onClose={onClose} onPick={onPick} />);
        expect(upiOption()).toHaveAttribute('aria-checked', 'false');
        expect(standardOption()).toHaveAttribute('aria-checked', 'true');
    });

    it('goes back to Standard after a pick so the next open starts on it', () => {
        const { onPick } = renderPicker();

        fireEvent.click(upiOption());
        fireEvent.click(createNowButton());

        expect(onPick).toHaveBeenCalledWith('upi');
        expect(upiOption()).toHaveAttribute('aria-checked', 'false');
        expect(standardOption()).toHaveAttribute('aria-checked', 'true');
    });
});
