import { fireEvent, render, screen } from '@testing-library/react';
import { Grid } from 'antd';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidDashboardCard from '../../components/summary/PostpaidDashboardCard';
import usePostpaidSummary, { refreshPostpaidSummary } from '../../hooks/usePostpaidSummary';
import { promoHideKey } from '../../utils/promoDismiss';
import { installMatchMedia } from '../fixtures/application';
import { SUMMARY_SCENARIOS } from '../fixtures/summaries';

const flags = vi.hoisted(() => ({ promo: true }));

vi.mock('@src/config-global', async () => ({
    ...(await vi.importActual<typeof import('@src/config-global')>('@src/config-global')),
    get POSTPAID_PROMO_ENABLED() {
        return flags.promo;
    },
}));
vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 11, subCorporateId: 0 } } }),
    useAppDispatch: () => vi.fn(),
}));
vi.mock('../../hooks/usePostpaidSummary', () => ({
    default: vi.fn(),
    refreshPostpaidSummary: vi.fn(),
}));
vi.mock('../../components/summary/SummaryPayModal', () => ({
    default: ({ billMonth }: { billMonth: string | null }) =>
        billMonth ? <span>{`Paying ${billMonth}`}</span> : null,
}));

const useSummary = usePostpaidSummary as unknown as Mock;

const show = (snapshot: object) =>
    useSummary.mockReturnValue({ refresh: vi.fn(), fetchedAt: null, ...snapshot });

const renderCard = (slot: 'side' | 'main' = 'side') =>
    render(
        <MemoryRouter>
            <PostpaidDashboardCard slot={slot} />
        </MemoryRouter>
    );

beforeAll(() => installMatchMedia());

beforeEach(() => {
    vi.clearAllMocks();
    flags.promo = true;
    window.localStorage.clear();
    vi.spyOn(Grid, 'useBreakpoint').mockReturnValue({ xl: true, lg: true });
});

afterEach(() => vi.restoreAllMocks());

describe('PostpaidDashboardCard', () => {
    it('renders nothing for a hidden company', () => {
        show({ status: 'ready', summary: { state: 'hidden' } });

        const { container } = renderCard();

        expect(container).toBeEmptyDOMElement();
    });

    it('keeps the marketing off while the promo flag is off', () => {
        flags.promo = false;
        show({ status: 'ready', summary: SUMMARY_SCENARIOS.notApplied.summary });

        const { container } = renderCard();

        expect(container).toBeEmptyDOMElement();
    });

    it('hides the marketing for 30 days from its close button, for this user', () => {
        show({ status: 'ready', summary: SUMMARY_SCENARIOS.notApplied.summary });
        renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Hide for 30 days' }));

        expect(screen.queryByText('Apply for Postpaid')).toBeNull();
        expect(window.localStorage.getItem(promoHideKey('11'))).not.toBeNull();
    });

    it('stays away while the user has hidden the marketing', () => {
        window.localStorage.setItem(
            promoHideKey('11'),
            new Date(Date.now() + 86400000).toISOString()
        );
        show({ status: 'ready', summary: SUMMARY_SCENARIOS.notApplied.summary });

        const { container } = renderCard();

        expect(container).toBeEmptyDOMElement();
    });

    it('shows a skeleton while the first summary loads', () => {
        show({ status: 'loading', summary: null });

        const { container } = renderCard();

        expect(container.querySelector('.ant-skeleton')).not.toBeNull();
    });

    it('offers a retry when the summary cannot load', () => {
        show({ status: 'error', summary: null });
        renderCard();

        expect(screen.getByText('We couldn’t load Peko Postpaid.')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Retry/ }));

        expect(refreshPostpaidSummary).toHaveBeenCalledTimes(1);
    });

    it('renders in the side column from 1200 px and in the main column below it', () => {
        show({ status: 'ready', summary: SUMMARY_SCENARIOS.activeNoBill.summary });

        expect(renderCard('main').container).toBeEmptyDOMElement();
        expect(renderCard('side').container).not.toBeEmptyDOMElement();

        (Grid.useBreakpoint as unknown as Mock).mockReturnValue({ xl: false, lg: true });
        expect(renderCard('side').container).toBeEmptyDOMElement();
        expect(renderCard('main').container.firstElementChild).toHaveClass('max-w-[640px]');
    });

    it('opens the pay window for the due bill', () => {
        show({ status: 'ready', summary: SUMMARY_SCENARIOS.activeDueBankTransfer.summary });
        renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Pay ₹ 2,373.75' }));

        expect(screen.getByText('Paying 2026-11')).toBeInTheDocument();
    });
});
