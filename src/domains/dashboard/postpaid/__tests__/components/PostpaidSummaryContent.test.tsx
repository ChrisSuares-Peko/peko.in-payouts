import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import PostpaidSummaryContent from '../../components/summary/PostpaidSummaryContent';
import { PostpaidSummary } from '../../types';
import { installMatchMedia } from '../fixtures/application';
import { SUMMARY_SCENARIOS, SummaryCardExpect } from '../fixtures/summaries';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => navigate,
}));

const AMBER = 'rgb(212, 107, 8)';
const ERROR_PANEL = 'rgb(255, 242, 240)';
const LINK = 'button.ant-btn-variant-link';

const onHide = vi.fn();
const onPay = vi.fn();
const onNavigate = vi.fn();

beforeAll(() => {
    process.env.TZ = 'Asia/Kolkata';
    installMatchMedia();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T11:00:00+05:30'));
});

afterAll(() => vi.useRealTimers());

beforeEach(() => vi.clearAllMocks());

const renderContent = (summary: PostpaidSummary, variant: 'card' | 'popover' = 'card') =>
    render(
        <PostpaidSummaryContent
            summary={summary}
            variant={variant}
            onHide={onHide}
            onPay={onPay}
            onNavigate={variant === 'popover' ? onNavigate : undefined}
        />
    );

const textsOf = (buttons: HTMLElement[]) =>
    buttons.map(button => (button.textContent ?? '').trim());

const mainButtons = (container: HTMLElement) =>
    textsOf(
        Array.from(container.querySelectorAll('button')).filter(
            button =>
                !button.classList.contains('ant-btn-variant-link') &&
                button.getAttribute('aria-label') !== 'Hide for 30 days'
        )
    );

const linkButtons = (container: HTMLElement) =>
    textsOf(Array.from(container.querySelectorAll<HTMLElement>(LINK))).filter(
        text => text !== 'Open'
    );

const noticeTone = (container: HTMLElement) => {
    const notice = container.querySelector<HTMLElement>('[role="status"]');
    if (!notice) return null;
    return notice.style.backgroundColor === ERROR_PANEL ? 'error' : 'warning';
};

const assertCard = (container: HTMLElement, card: SummaryCardExpect) => {
    if (card.tag) expect(screen.getAllByText(card.tag).length).toBeGreaterThan(0);
    if (card.open) expect(screen.getByRole('button', { name: /Open/ })).toBeInTheDocument();
    if (card.alert) expect(noticeTone(container)).toBe(card.alert);
    (card.texts ?? []).forEach(text => expect(screen.getAllByText(text).length).toBeGreaterThan(0));
    (card.absent ?? []).forEach(text => expect(screen.queryByText(text)).toBeNull());
    if (card.buttons) expect(mainButtons(container)).toEqual(card.buttons);
    if (card.links) expect(linkButtons(container)).toEqual(card.links);
    if (card.serviceChips !== undefined) {
        const list = screen.getByRole('list', { name: 'Services' });
        expect(within(list).getAllByRole('listitem')).toHaveLength(card.serviceChips);
    }
    if (card.hideButton)
        expect(screen.getByRole('button', { name: card.hideButton })).toBeInTheDocument();
    if (card.barColor === 'amber') {
        const fill = screen.getByRole('progressbar').querySelector<HTMLElement>('.ant-progress-bg');
        expect(fill?.style.background).toBe(AMBER);
    }
};

const cardScenarios = Object.entries(SUMMARY_SCENARIOS).filter(
    ([, scenario]) => scenario.expect.card
);

describe('PostpaidSummaryContent, card', () => {
    it.each(cardScenarios)('%s shows what the card must show', (_, scenario) => {
        const { container } = renderContent(scenario.summary);

        assertCard(container, scenario.expect.card as SummaryCardExpect);
    });

    it('names an advance transfer waiting for verification before any bill is issued', () => {
        const { summary } = SUMMARY_SCENARIOS.activeNoBill;
        renderContent({
            ...summary,
            account: {
                ...summary.account!,
                pendingPayment: {
                    id: 31,
                    amount: '1836.00',
                    createdAt: '2026-12-02T05:00:00.000Z',
                },
            },
        });

        expect(
            screen.getByText(
                'We got your bank transfer of ₹ 1,836.00 on 02 Dec 2026. It is added to your credit once our team verifies it.'
            )
        ).toBeInTheDocument();
    });

    it('describes the usage bar for screen readers', () => {
        renderContent(SUMMARY_SCENARIOS.activeDueAutopay.summary);

        const bar = screen.getByRole('progressbar');
        expect(bar).toHaveAttribute('aria-valuenow', '8');
        expect(bar).toHaveAttribute('aria-label', '8% of your limit used');
    });

    it('hides the marketing from the card close button', () => {
        renderContent(SUMMARY_SCENARIOS.notApplied.summary);

        fireEvent.click(screen.getByRole('button', { name: 'Hide for 30 days' }));

        expect(onHide).toHaveBeenCalledTimes(1);
    });

    it('opens the pay window for the due bill and links to the bill page', () => {
        renderContent(SUMMARY_SCENARIOS.activeDueBankTransfer.summary);

        fireEvent.click(screen.getByRole('button', { name: 'Pay ₹ 2,373.75' }));
        fireEvent.click(screen.getByRole('button', { name: 'View bill' }));

        expect(onPay).toHaveBeenCalledWith(expect.objectContaining({ billMonth: '2026-11' }));
        expect(navigate).toHaveBeenCalledWith('/postpaid/bills/2026-11');
    });

    it('sends a draft to the Postpaid entry route and the Open link to the Postpaid home', () => {
        renderContent(SUMMARY_SCENARIOS.draft.summary);
        fireEvent.click(screen.getByRole('button', { name: 'Continue application' }));

        renderContent(SUMMARY_SCENARIOS.activeNoBill.summary);
        fireEvent.click(screen.getByRole('button', { name: /Open/ }));

        expect(navigate).toHaveBeenNthCalledWith(1, '/postpaid');
        expect(navigate).toHaveBeenNthCalledWith(2, '/postpaid/dashboard');
    });

    it('shows the apply steps of a draft once the next step is known', () => {
        const { draft } = SUMMARY_SCENARIOS;
        const { container } = renderContent({
            ...draft.summary,
            application: { ...draft.summary.application!, nextStep: 'signatory' },
        });

        const label = '2 of 4 steps done · Next: Authorised signatory';
        expect(screen.getByText(label)).toBeInTheDocument();
        expect(screen.getByRole('img', { name: label })).toBeInTheDocument();
        expect(container.querySelectorAll('.ant-progress-status-success')).toHaveLength(2);
    });

    it('leaves the steps out of a draft while the next step is unknown', () => {
        renderContent(SUMMARY_SCENARIOS.draft.summary);

        expect(screen.queryByText(/steps done/)).toBeNull();
    });

    it('gives each action the kind and size of the design', () => {
        const button = (name: string | RegExp) => screen.getByRole('button', { name });

        const review = renderContent(SUMMARY_SCENARIOS.inReview.summary);
        expect(button('View application')).not.toHaveClass('ant-btn-primary');
        review.unmount();

        const approved = renderContent(SUMMARY_SCENARIOS.approved.summary);
        expect(button('Review offer and activate')).toHaveClass('ant-btn-primary', 'ant-btn-lg');
        approved.unmount();

        const autopay = renderContent(SUMMARY_SCENARIOS.activeDueAutopay.summary);
        expect(button('View bill')).toHaveClass(
            'ant-btn-color-primary',
            'ant-btn-variant-outlined'
        );
        expect(button(/Open/)).toHaveClass('ant-btn-color-primary', 'ant-btn-variant-link');
        autopay.unmount();

        renderContent(SUMMARY_SCENARIOS.activePending.summary);
        expect(button('View bill')).not.toHaveClass('ant-btn-primary');
    });
});

describe('PostpaidSummaryContent, popover', () => {
    it('drops the card-only row from the marketing', () => {
        renderContent(SUMMARY_SCENARIOS.notApplied.summary, 'popover');

        expect(screen.queryByText('New')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Hide for 30 days' })).toBeNull();
        expect(screen.getByText('Apply for Postpaid')).toBeInTheDocument();
    });

    it('closes the popover before following a link', () => {
        renderContent(SUMMARY_SCENARIOS.activeDueAutopay.summary, 'popover');

        fireEvent.click(screen.getByRole('button', { name: 'View bill' }));

        expect(onNavigate).toHaveBeenCalledTimes(1);
        expect(navigate).toHaveBeenCalledWith('/postpaid/bills/2026-11');
    });

    it('closes the popover before opening the pay window', () => {
        renderContent(SUMMARY_SCENARIOS.pausedOverdue.summary, 'popover');

        fireEvent.click(screen.getByRole('button', { name: 'Pay ₹ 12,350.00' }));

        expect(onNavigate).toHaveBeenCalledTimes(1);
        expect(onPay).toHaveBeenCalledWith(expect.objectContaining({ billMonth: '2026-10' }));
    });
});
