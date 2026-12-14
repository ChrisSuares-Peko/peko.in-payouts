import { ComponentProps } from 'react';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { formatCompleteDate } from '@utils/dateFormat';

import KybCredentialsForm from '../../../component/paymentLinksKyb/KybCredentialsForm';
import { PaymentLinksKybCredentials } from '../../../types/paymentLinksKyb';

vi.mock('@components/molecular/modals/ConfirmationModal', async () => ({
    default: (await import('../../fixtures/paymentLinksKybStubs')).ConfirmationModalStub,
}));

const NOT_CONFIGURED: PaymentLinksKybCredentials = {
    keyId: null,
    configured: false,
    updatedAt: null,
};

const UPDATED_AT = '2026-12-03T09:30:00.000Z';

const CONFIGURED: PaymentLinksKybCredentials = {
    keyId: 'key_live_A1b2C3',
    configured: true,
    updatedAt: UPDATED_AT,
};

const NEW_KEYS = { keyId: 'key_live_N3wK3y', keySecret: 'secret_N3wS3cret' };

const renderForm = (props: Partial<ComponentProps<typeof KybCredentialsForm>> = {}) => {
    const onSave = vi.fn().mockResolvedValue(true);
    render(
        <KybCredentialsForm
            credentials={NOT_CONFIGURED}
            canUpdate
            editable
            saving={false}
            disabled={false}
            onSave={onSave}
            {...props}
        />
    );
    return onSave;
};

const keyIdInput = () => screen.getByPlaceholderText('Enter the key ID');
const keySecretInput = () => screen.getByPlaceholderText('Enter the key secret');

const fillKeys = () => {
    fireEvent.change(keyIdInput(), { target: { value: NEW_KEYS.keyId } });
    fireEvent.change(keySecretInput(), { target: { value: NEW_KEYS.keySecret } });
};

describe('KybCredentialsForm', () => {
    it('says when no keys have been added', () => {
        renderForm();

        expect(screen.getByText('No API keys added yet.')).toBeInTheDocument();
    });

    it('shows the configured key ID and when it changed, never the secret', () => {
        renderForm({ credentials: CONFIGURED });

        expect(screen.getByText('Configured')).toBeInTheDocument();
        expect(screen.getByText('key_live_A1b2C3')).toBeInTheDocument();
        expect(
            screen.getByText(`Last updated ${formatCompleteDate(UPDATED_AT)}`)
        ).toBeInTheDocument();
    });

    it('is read-only for an admin who cannot update', () => {
        renderForm({ canUpdate: false, credentials: CONFIGURED });

        expect(screen.queryByPlaceholderText('Enter the key ID')).not.toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(
            screen.queryByText('You can add API keys once the application is under review.')
        ).not.toBeInTheDocument();
    });

    it('explains when keys can be added', () => {
        renderForm({ editable: false });

        expect(
            screen.getByText('You can add API keys once the application is under review.')
        ).toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Enter the key ID')).not.toBeInTheDocument();
    });

    it('hides the secret as it is typed', () => {
        renderForm();

        expect(keySecretInput()).toHaveAttribute('type', 'password');
    });

    it('keeps Save keys disabled until both keys are valid', async () => {
        renderForm();

        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Save keys' })).toBeDisabled()
        );
        fireEvent.change(keyIdInput(), { target: { value: NEW_KEYS.keyId } });
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Save keys' })).toBeDisabled()
        );
        fireEvent.change(keySecretInput(), { target: { value: NEW_KEYS.keySecret } });

        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Save keys' })).toBeEnabled()
        );
    });

    it('reports whitespace in a key once the field is left', async () => {
        renderForm();

        fireEvent.change(keyIdInput(), { target: { value: 'key_live A1b2C3' } });
        fireEvent.blur(keyIdInput());

        expect(await screen.findByText('Key ID cannot contain whitespace')).toBeInTheDocument();
    });

    it('saves new keys straight away and clears the form', async () => {
        const onSave = renderForm();
        fillKeys();
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Save keys' })).toBeEnabled()
        );

        fireEvent.click(screen.getByRole('button', { name: 'Save keys' }));

        await waitFor(() => expect(onSave).toHaveBeenCalledWith(NEW_KEYS));
        await waitFor(() => expect(keyIdInput()).toHaveValue(''));
        expect(keySecretInput()).toHaveValue('');
    });

    it('keeps what was typed when saving fails', async () => {
        const onSave = renderForm();
        onSave.mockResolvedValue(false);
        fillKeys();
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Save keys' })).toBeEnabled()
        );

        fireEvent.click(screen.getByRole('button', { name: 'Save keys' }));

        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(keyIdInput()).toHaveValue(NEW_KEYS.keyId);
        expect(keySecretInput()).toHaveValue(NEW_KEYS.keySecret);
    });

    it('asks before replacing keys that are already configured', async () => {
        const onSave = renderForm({ credentials: CONFIGURED });
        fillKeys();
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Replace keys' })).toBeEnabled()
        );

        fireEvent.click(screen.getByRole('button', { name: 'Replace keys' }));
        const dialog = await screen.findByRole('dialog', {
            name: "Replace this corporate's API keys?",
        });
        expect(onSave).not.toHaveBeenCalled();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Replace' }));

        await waitFor(() => expect(onSave).toHaveBeenCalledWith(NEW_KEYS));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(keyIdInput()).toHaveValue('');
    });

    it('replaces nothing when the replacement is cancelled', async () => {
        const onSave = renderForm({ credentials: CONFIGURED });
        fillKeys();
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Replace keys' })).toBeEnabled()
        );

        fireEvent.click(screen.getByRole('button', { name: 'Replace keys' }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'No' }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(onSave).not.toHaveBeenCalled();
        expect(keyIdInput()).toHaveValue(NEW_KEYS.keyId);
    });

    it('holds the form while another action runs', async () => {
        renderForm({ disabled: true });

        expect(keyIdInput()).toBeDisabled();
        expect(keySecretInput()).toBeDisabled();
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Save keys' })).toBeDisabled()
        );
    });

    it('spins Save keys while the keys are checked and saved', () => {
        renderForm({ saving: true });

        expect(screen.getByRole('button', { name: /Save keys/ })).toHaveClass('ant-btn-loading');
    });
});
