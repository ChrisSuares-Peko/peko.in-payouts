import '@testing-library/jest-dom/vitest';

import { ReactElement } from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PaymentLinkOrder } from '../../types/paymentLinks';
import PaymentLinkColumns from '../../utils/paymentLinkColumn';

const statusColumn = () =>
    PaymentLinkColumns({ tooltipText: '', setTooltipText: () => {} }).find(
        column => column.key === 'status'
    ) as { dataIndex: string; render: (value: string, record: PaymentLinkOrder) => ReactElement };

const rowWith = (status: string, statusLabel: string | null) =>
    ({ status, statusLabel }) as PaymentLinkOrder;

describe('payment links report status column', () => {
    it('shows the status in words', () => {
        const column = statusColumn();

        render(column.render('PARTIALLY_PAID', rowWith('PARTIALLY_PAID', 'Partially paid')));

        expect(screen.getByText('Partially paid')).toBeInTheDocument();
        expect(screen.queryByText('PARTIALLY_PAID')).not.toBeInTheDocument();
    });

    it('shows a dash for a link without a status', () => {
        render(statusColumn().render('', rowWith('', null)));

        expect(screen.getByText('-')).toBeInTheDocument();
    });

    it('still sorts on the stored status', () => {
        expect(statusColumn().dataIndex).toBe('status');
    });
});
