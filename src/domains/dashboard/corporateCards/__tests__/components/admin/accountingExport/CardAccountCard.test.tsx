import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CardAccountCard from '../../../../components/admin/accountingExport/CardAccountCard';

const bankOptions = [
    { value: '1150', label: 'Peko Corporate Card' },
    { value: '1100', label: 'HDFC Current' },
];

const renderCard = (overrides: Partial<React.ComponentProps<typeof CardAccountCard>> = {}) => {
    const onSave = vi.fn().mockResolvedValue(true);
    const onSyncChart = vi.fn();
    render(
        <CardAccountCard
            cardAccount={null}
            suggestedName="Peko Corporate Card"
            bankOptions={bankOptions}
            chartLoading={false}
            saving={false}
            onSave={onSave}
            onSyncChart={onSyncChart}
            {...overrides}
        />
    );
    return { onSave, onSyncChart };
};

const button = (text: RegExp | string) =>
    screen.getByText(text).closest('button') as HTMLButtonElement;
const selectInput = (label: string) =>
    screen.getAllByLabelText(label).find(element => element.tagName === 'INPUT') as HTMLElement;

beforeEach(() => vi.clearAllMocks());

describe('CardAccountCard', () => {
    it('creates the account under the suggested name, editable before saving', () => {
        const { onSave } = renderCard();

        const name = screen.getByLabelText('Account name') as HTMLInputElement;
        expect(name.value).toBe('Peko Corporate Card');
        fireEvent.change(name, { target: { value: '  Peko Card – Ops  ' } });
        fireEvent.click(button('Save card account'));

        expect(onSave).toHaveBeenCalledWith({ create: { name: 'Peko Card – Ops' } });
    });

    it('refuses to save a blank name', () => {
        renderCard();

        fireEvent.change(screen.getByLabelText('Account name'), { target: { value: ' ' } });

        expect(button('Save card account')).toBeDisabled();
    });

    it('lets the corporate pick an existing bank account instead, with a shortcut to sync the chart', () => {
        const { onSave, onSyncChart } = renderCard();

        fireEvent.click(screen.getByLabelText('Use an existing account'));
        expect(button('Save card account')).toBeDisabled();

        fireEvent.click(button(/Sync chart/));
        expect(onSyncChart).toHaveBeenCalled();

        fireEvent.mouseDown(selectInput('Existing account'));

        fireEvent.click(screen.getByText('HDFC Current'));
        fireEvent.click(button('Save card account'));

        expect(onSave).toHaveBeenCalledWith({ accountId: '1100' });
    }, 15000);

    it('shows the chosen account and reopens the setup on Change', () => {
        renderCard({ cardAccount: { id: '1150', name: 'Peko Corporate Card' } });

        expect(screen.getByText('Peko Corporate Card')).toBeInTheDocument();
        expect(screen.queryByLabelText('Account name')).toBeNull();

        fireEvent.click(button('Change'));
        expect(screen.getByLabelText('Use an existing account')).toBeChecked();

        fireEvent.click(button('Cancel'));

        expect(screen.queryByLabelText('Use an existing account')).toBeNull();
    });

    it('starts over in create mode when the account disappears after a switch', () => {
        const onSave = vi.fn().mockResolvedValue(true);
        const { rerender } = render(
            <CardAccountCard
                cardAccount={{ id: '1150', name: 'Peko Corporate Card' }}
                suggestedName="Peko Corporate Card"
                bankOptions={bankOptions}
                chartLoading={false}
                saving={false}
                onSave={onSave}
                onSyncChart={vi.fn()}
            />
        );
        fireEvent.click(button('Change'));
        expect(screen.getByLabelText('Use an existing account')).toBeChecked();

        rerender(
            <CardAccountCard
                cardAccount={null}
                suggestedName="Peko Corporate Card"
                bankOptions={bankOptions}
                chartLoading={false}
                saving={false}
                onSave={onSave}
                onSyncChart={vi.fn()}
            />
        );

        expect(screen.getByLabelText('Create an account in Zoho Books')).toBeChecked();
        expect(screen.queryByText('Cancel')).toBeNull();
        fireEvent.click(button('Save card account'));
        expect(onSave).toHaveBeenCalledWith({ create: { name: 'Peko Corporate Card' } });
    });

    it('disables everything while the connection is switching or the save is running', () => {
        renderCard({ saving: true });

        expect(screen.getByLabelText('Account name')).toBeDisabled();
        expect(button('Save card account')).toBeDisabled();
    });
});
