import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidForm } from '../../api/postpaidApi';
import ApplyLanding from '../../pages/ApplyLanding';
import { form, installMatchMedia } from '../fixtures/application';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async importOriginal => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => mockNavigate,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../api/postpaidApi', () => ({
    getPostpaidForm: vi.fn(),
}));

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 11 } } })
    );
});

describe('ApplyLanding', () => {
    it('shows the landing copy with the bill due day from settings and starts the business step', async () => {
        (getPostpaidForm as unknown as Mock).mockResolvedValue({
            form,
            settings: { paymentDays: 18, retryDays: [], eligibleServices: [] },
        });

        render(
            <MemoryRouter>
                <ApplyLanding />
            </MemoryRouter>
        );

        expect(screen.getByText('Peko Postpaid — Buy Now, Pay Once a Month')).toBeInTheDocument();
        await waitFor(() => expect(screen.getByText('18 Days to Pay')).toBeInTheDocument());
        expect(screen.getByText('Apply Online')).toBeInTheDocument();
        expect(
            screen.getByText('Keep your company documents ready before you start.')
        ).toBeInTheDocument();

        fireEvent.click(screen.getByText('Apply for Postpaid'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/apply/business');
    });

    it('keeps the button disabled and explains when no form is published', async () => {
        (getPostpaidForm as unknown as Mock).mockResolvedValue({ form: null, settings: null });

        render(
            <MemoryRouter>
                <ApplyLanding />
            </MemoryRouter>
        );

        await waitFor(() =>
            expect(
                screen.getByText('Postpaid applications are not open yet. Please check back later.')
            ).toBeInTheDocument()
        );
        expect(screen.getByText('20 Days to Pay')).toBeInTheDocument();
        expect(screen.getByText('Apply for Postpaid').closest('button')).toBeDisabled();
    });
});
