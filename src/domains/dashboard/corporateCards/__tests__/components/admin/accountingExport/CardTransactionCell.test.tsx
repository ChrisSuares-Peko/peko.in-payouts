import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ExportRow } from '../../../../../Reports/accountingExport/types';
import CardTransactionCell from '../../../../components/admin/accountingExport/CardTransactionCell';

const row = (overrides: Partial<ExportRow> = {}): ExportRow =>
    ({
        rowKey: 'CARD:CC000009:CARD_SPEND',
        entryKey: 'CC000009:CARD_SPEND',
        kind: 'CARD_SPEND',
        kindLabel: 'Card spend',
        entryType: 'expense',
        direction: 'OUT',
        exportable: true,
        refundOf: null,
        sourceType: 'CARD',
        corporateTxnId: 'CC000009',
        operator: 'Swiggy',
        serviceCategory: 'Food & Dining',
        paymentMode: 'RuPay card',
        dependsOn: null,
        record: null,
        card: {
            last4: '1234',
            member: 'Asha',
            holderId: '42',
            merchant: 'Swiggy',
            merchantCity: 'Bengaluru',
            category: 'Food & Dining',
            channel: 'RUPAY',
            approval: 'Pending',
            approvalReason: null,
            parentCorporateTxnId: null,
            statusLabel: 'Completed',
        },
        ...overrides,
    }) as ExportRow;

describe('CardTransactionCell', () => {
    it('shows the merchant, the kind, the card and member, the category and channel, and the id', () => {
        render(<CardTransactionCell row={row()} />);

        expect(screen.getByText('Swiggy')).toBeInTheDocument();
        expect(screen.getByText('Card spend')).toBeInTheDocument();
        expect(screen.getByText('•••• 1234 · Asha')).toBeInTheDocument();
        expect(screen.getByText('Food & Dining · RuPay card')).toBeInTheDocument();
        expect(screen.getByText('#CC000009')).toBeInTheDocument();
        expect(screen.queryByText('Rejected')).toBeNull();
    });

    it('flags a spend the admin rejected and a refund waiting on its spend', () => {
        render(
            <CardTransactionCell
                row={row({
                    card: { ...row().card!, approval: 'Rejected', approvalReason: 'Personal' },
                })}
            />
        );
        expect(screen.getByText('Rejected')).toBeInTheDocument();

        render(
            <CardTransactionCell
                row={row({
                    kind: 'CARD_REFUND',
                    kindLabel: 'Card refund',
                    refundOf: 'CARD_SPEND',
                    dependsOn: {
                        kind: 'CARD_SPEND',
                        corporateTxnId: 'CC000009',
                        status: null,
                        providerEntryId: null,
                    },
                })}
            />
        );
        expect(screen.getByText('Export the original first')).toBeInTheDocument();
    });

    it('falls back when the card details are missing', () => {
        render(
            <CardTransactionCell
                row={row({ card: null, paymentMode: null, serviceCategory: null })}
            />
        );

        expect(screen.getByText('— · —')).toBeInTheDocument();
        expect(screen.queryByText(/••••/)).toBeNull();
    });
});
