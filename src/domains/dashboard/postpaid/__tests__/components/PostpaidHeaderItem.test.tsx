import { fireEvent, render, screen, within } from '@testing-library/react';
import { Grid } from 'antd';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidHeaderItem from '../../components/summary/PostpaidHeaderItem';
import usePostpaidSummary from '../../hooks/usePostpaidSummary';
import { PostpaidSummary } from '../../types';
import { installMatchMedia } from '../fixtures/application';
import { SUMMARY_SCENARIOS, SummaryHeaderExpect } from '../fixtures/summaries';

const flags = vi.hoisted(() => ({ promo: true }));

vi.mock('@src/config-global', async () => ({
    ...(await vi.importActual<typeof import('@src/config-global')>('@src/config-global')),
    get POSTPAID_PROMO_ENABLED() {
        return flags.promo;
    },
}));
vi.mock('../../hooks/usePostpaidSummary', () => ({
    default: vi.fn(),
    refreshPostpaidSummary: vi.fn(),
}));
vi.mock('../../components/summary/SummaryPayModal', () => ({
    default: ({ billMonth }: { billMonth: string | null }) =>
        billMonth ? <span>{`Paying ${billMonth}`}</span> : null,
}));

const DOT_COLORS = {
    amber: 'rgb(212, 136, 6)',
    green: 'rgb(56, 158, 13)',
    red: 'rgb(255, 58, 58)',
};
const AMBER_BAR = 'rgb(212, 107, 8)';

const useSummary = usePostpaidSummary as unknown as Mock;

const show = (summary: PostpaidSummary | null, status = 'ready') =>
    useSummary.mockReturnValue({ status, summary, fetchedAt: null, refresh: vi.fn() });

const renderItem = () =>
    render(
        <MemoryRouter>
            <PostpaidHeaderItem />
        </MemoryRouter>
    );

const triggerIn = (container: HTMLElement) =>
    container.querySelector<HTMLButtonElement>(
        'button[aria-haspopup="dialog"]'
    ) as HTMLButtonElement;

const assertHeader = (trigger: HTMLButtonElement, header: SummaryHeaderExpect) => {
    if (header.ariaLabel) expect(trigger).toHaveAttribute('aria-label', header.ariaLabel);
    if (header.value) expect(within(trigger).getByText(header.value)).toBeInTheDocument();
    if (header.pill) expect(within(trigger).getByText(header.pill)).toBeInTheDocument();
    if (header.badge) expect(within(trigger).getByText(header.badge)).toBeInTheDocument();
    if (header.dot !== undefined) {
        const dot = trigger.querySelector<HTMLElement>('.ant-badge-status-dot');
        if (header.dot === null) expect(dot).toBeNull();
        else expect(dot?.style.background).toBe(DOT_COLORS[header.dot]);
    }
    const fill = trigger.querySelector<HTMLElement>('.ant-progress-bg');
    if (header.barWidth !== undefined) {
        expect(
            Math.abs(parseFloat(fill?.style.width ?? 'NaN') - header.barWidth)
        ).toBeLessThanOrEqual(0.01);
    }
    if (header.barColor === 'amber') expect(fill?.style.background).toBe(AMBER_BAR);
};

beforeAll(() => {
    installMatchMedia();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T11:00:00+05:30'));
});

afterAll(() => vi.useRealTimers());

beforeEach(() => {
    vi.clearAllMocks();
    flags.promo = true;
    vi.spyOn(Grid, 'useBreakpoint').mockReturnValue({ xl: true, lg: true });
});

afterEach(() => vi.restoreAllMocks());

describe('PostpaidHeaderItem', () => {
    it.each(Object.entries(SUMMARY_SCENARIOS))(
        '%s shows what the header must show',
        (_, scenario) => {
            show(scenario.summary);

            const { container } = renderItem();

            if (!scenario.expect.header) {
                expect(container).toBeEmptyDOMElement();
                return;
            }
            assertHeader(triggerIn(container), scenario.expect.header);
        }
    );

    it('shows nothing for the marketing while the promo flag is off', () => {
        flags.promo = false;
        show(SUMMARY_SCENARIOS.notApplied.summary);

        expect(renderItem().container).toBeEmptyDOMElement();
    });

    it('drops the label below 1200 px and the whole item below 992 px', () => {
        show(SUMMARY_SCENARIOS.activeDueAutopay.summary);
        (Grid.useBreakpoint as unknown as Mock).mockReturnValue({ xl: false, lg: true });
        const { container, unmount } = renderItem();

        expect(within(triggerIn(container)).queryByText('Postpaid')).toBeNull();
        expect(within(triggerIn(container)).getByText('₹ 45,790.25')).toBeInTheDocument();
        unmount();

        (Grid.useBreakpoint as unknown as Mock).mockReturnValue({ xl: false, lg: false });
        expect(renderItem().container).toBeEmptyDOMElement();
    });

    it('shows two grey bars while the first summary loads and nothing when it fails', () => {
        show(null, 'loading');
        const { unmount } = renderItem();

        expect(screen.getByRole('status', { name: 'Loading Peko Postpaid' })).toHaveAttribute(
            'aria-busy',
            'true'
        );
        unmount();

        show(null, 'error');
        expect(renderItem().container).toBeEmptyDOMElement();
    });

    it('opens the summary in a popover, closes it on Esc and gives focus back', () => {
        show(SUMMARY_SCENARIOS.activeDueAutopay.summary);
        const trigger = triggerIn(renderItem().container);

        fireEvent.click(trigger);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'View bill' })).toBeInTheDocument();

        fireEvent.keyDown(document, { key: 'Escape' });

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
    });

    it('closes the popover when a link inside is followed, and opens the pay window after closing', () => {
        show(SUMMARY_SCENARIOS.activeDueBankTransfer.summary);
        const trigger = triggerIn(renderItem().container);

        fireEvent.click(trigger);
        fireEvent.click(screen.getByRole('button', { name: 'Pay ₹ 2,373.75' }));

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText('Paying 2026-11')).toBeInTheDocument();
    });
});
