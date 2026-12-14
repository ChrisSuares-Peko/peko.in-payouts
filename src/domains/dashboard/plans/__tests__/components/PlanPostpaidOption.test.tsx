import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PlanPostpaidOption from '../../components/postpaid/PlanPostpaidOption';
import { SubscriptionPostpaid } from '../../hooks/useSubscriptionPostpaid';

const optionProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));
const modalProps = vi.hoisted(() => ({ current: null as Record<string, unknown> | null }));

vi.mock('../../../paymentsV2/components/postpaid/PostpaidPaymentOption', () => ({
    default: (props: Record<string, unknown>) => {
        optionProps.current = props;
        return <div data-testid="postpaid-row" />;
    },
}));
vi.mock('../../../paymentsV2/components/postpaid/PostpaidConfirmModal', () => ({
    default: (props: Record<string, unknown>) => {
        modalProps.current = props;
        return null;
    },
}));

const postpaid = (over: Partial<SubscriptionPostpaid> = {}) =>
    ({
        enabled: true,
        visible: true,
        state: 'available',
        eligibility: { state: 'available' },
        isLoading: false,
        refetch: vi.fn(),
        markFailed: vi.fn(),
        clearFailed: vi.fn(),
        isConfirmOpen: true,
        openConfirm: vi.fn(),
        closeConfirm: vi.fn(),
        confirm: vi.fn(),
        isPaying: false,
        ...over,
    }) as unknown as SubscriptionPostpaid;

describe('PlanPostpaidOption', () => {
    it('hides itself when Peko Postpaid is not offered to the company', () => {
        render(
            <PlanPostpaidOption
                postpaid={postpaid({ visible: false })}
                amount={1180}
                serviceName="Peko+"
                selected={false}
                onSelect={vi.fn()}
            />
        );

        expect(screen.queryByTestId('postpaid-row')).not.toBeInTheDocument();
    });

    it('offers Peko Postpaid for the plan and confirms with the renewal note', () => {
        const onSelect = vi.fn();
        const state = postpaid();
        render(
            <PlanPostpaidOption
                postpaid={state}
                amount={1180}
                serviceName="Peko+"
                selected
                onSelect={onSelect}
                note="Renews from your Peko Postpaid credit while credit is available. Cancel anytime."
            />
        );

        expect(screen.getByTestId('postpaid-row')).toBeInTheDocument();
        expect(optionProps.current).toMatchObject({
            payable: 1180,
            serviceKey: 'purchase_subscription',
            serviceName: 'Peko+',
            selected: true,
            onSelect,
        });
        expect(modalProps.current).toMatchObject({
            open: true,
            payable: 1180,
            serviceLabel: 'Peko+',
            note: 'Renews from your Peko Postpaid credit while credit is available. Cancel anytime.',
            onConfirm: state.confirm,
        });
    });
});
