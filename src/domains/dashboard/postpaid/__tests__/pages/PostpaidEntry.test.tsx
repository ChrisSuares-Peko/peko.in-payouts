import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import useServiceAccess from '@src/hooks/useSubscriptionCheck';

import usePostpaidApplication from '../../hooks/usePostpaidApplication';
import usePostpaidWallet from '../../hooks/usePostpaidWallet';
import PostpaidEntry from '../../pages/PostpaidEntry';
import { installMatchMedia } from '../fixtures/application';

vi.mock('@src/hooks/useSubscriptionCheck', () => ({ default: vi.fn() }));
vi.mock('../../hooks/usePostpaidApplication', () => ({ default: vi.fn() }));
vi.mock('../../hooks/usePostpaidWallet', () => ({ default: vi.fn() }));

const loaded = { isLoading: false, loadFailed: false, refetch: vi.fn() };

const given = ({
    onPlan,
    wallet = null,
    application = null,
}: {
    onPlan?: boolean;
    wallet?: unknown;
    application?: unknown;
}) => {
    (useServiceAccess as unknown as Mock).mockReturnValue(onPlan);
    (usePostpaidWallet as unknown as Mock).mockReturnValue({ ...loaded, wallet });
    (usePostpaidApplication as unknown as Mock).mockReturnValue({ ...loaded, application });
};

const renderEntry = () =>
    render(
        <MemoryRouter initialEntries={['/postpaid']}>
            <Routes>
                <Route path="/postpaid" element={<PostpaidEntry />} />
                <Route path="*" element={<p>Moved on</p>} />
            </Routes>
        </MemoryRouter>
    );

describe('PostpaidEntry', () => {
    beforeEach(() => {
        installMatchMedia();
        vi.clearAllMocks();
    });

    it('tells a company whose plan has no Postpaid and no account to look at plans', () => {
        given({ onPlan: false });

        renderEntry();

        expect(screen.getByText('Peko Postpaid isn’t included in your plan')).toBeInTheDocument();
        expect(screen.getByText('View plans')).toBeInTheDocument();
    });

    it('still takes an account holder to their account when the plan lost Postpaid', () => {
        given({ onPlan: false, wallet: { id: '7' } });

        renderEntry();

        expect(screen.getByText('Moved on')).toBeInTheDocument();
    });

    it('sends a company on a plan with Postpaid onwards as before', () => {
        given({ onPlan: true });

        renderEntry();

        expect(screen.getByText('Moved on')).toBeInTheDocument();
    });

    it('waits while the plan answer is not known yet', () => {
        given({ onPlan: undefined });

        const { container } = renderEntry();

        expect(container.querySelector('.ant-skeleton')).not.toBeNull();
    });
});
