import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CellHelpers } from '../../../../../Reports/accountingExport/components/workspace/columns';
import { ExportRow } from '../../../../../Reports/accountingExport/types';
import { cardColumnOverrides } from '../../../../components/admin/accountingExport/cardColumns';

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
        card: null,
        ...overrides,
    }) as ExportRow;

const helpers = (): CellHelpers => ({
    select: vi.fn(() => <div>expense-select</div>),
    accountOptions: [{ value: '6210', label: 'Meals' }],
    bankOptions: [{ value: '1150', label: 'Peko Corporate Card' }],
});

const CARD = { id: '1150', name: 'Peko Corporate Card' };
const refund = (overrides: Partial<ExportRow> = {}) =>
    row({
        rowKey: 'CARD:CC000010:CARD_REFUND',
        entryKey: 'CC000010:CARD_REFUND',
        kind: 'CARD_REFUND',
        kindLabel: 'Card refund',
        entryType: 'expense_refund',
        direction: 'IN',
        corporateTxnId: 'CC000010',
        ...overrides,
    });

describe('cardColumnOverrides', () => {
    it('keeps the Debit and Credit columns of Reports and renders the card transaction cell', () => {
        const overrides = cardColumnOverrides(CARD);

        render(
            <>
                {overrides.transaction!(row())}
                {overrides.debit!.title}
                {overrides.credit!.title}
            </>
        );

        expect(screen.getByText('Swiggy')).toBeInTheDocument();
        expect(screen.getByText('Debit account')).toBeInTheDocument();
        expect(screen.getByText('Credit account')).toBeInTheDocument();
    });

    it('debits the expense account and credits the locked card account on a spend', () => {
        const cells = helpers();
        const overrides = cardColumnOverrides(CARD);

        render(
            <>
                {overrides.debit!.render(row(), cells)}
                {overrides.credit!.render(row(), cells)}
            </>
        );

        expect(cells.select).toHaveBeenCalledTimes(1);
        expect(cells.select).toHaveBeenCalledWith(
            expect.objectContaining({ corporateTxnId: 'CC000009' }),
            'debitAccountId',
            cells.accountOptions,
            'Select expense account',
            true
        );
        expect(screen.getByText('Peko Corporate Card')).toBeInTheDocument();
        expect(screen.getByText('Paid through')).toBeInTheDocument();
    });

    it('debits the locked card account and credits the expense account on a refund', () => {
        const cells = helpers();
        const overrides = cardColumnOverrides(CARD);

        render(
            <>
                {overrides.debit!.render(refund(), cells)}
                {overrides.credit!.render(refund(), cells)}
            </>
        );

        expect(cells.select).toHaveBeenCalledTimes(1);
        expect(cells.select).toHaveBeenCalledWith(
            expect.objectContaining({ corporateTxnId: 'CC000010' }),
            'creditAccountId',
            cells.accountOptions,
            'Select expense account',
            true
        );
        expect(screen.getByText('Peko Corporate Card')).toBeInTheDocument();
        expect(screen.getByText('Refunded to')).toBeInTheDocument();
    });

    it('says the account is not set until it exists and dashes rows that never post, on either side', () => {
        render(
            <>
                {cardColumnOverrides(null).credit!.render(row(), helpers())}
                {cardColumnOverrides(null).debit!.render(refund(), helpers())}
                {cardColumnOverrides(CARD).credit!.render(row({ exportable: false }), helpers())}
                {cardColumnOverrides(CARD).debit!.render(refund({ exportable: false }), helpers())}
            </>
        );

        expect(screen.getAllByText('Not set')).toHaveLength(2);
        expect(screen.getAllByText('—')).toHaveLength(2);
    });

    it('never offers the card account itself as the expense account', () => {
        const cells = helpers();
        cells.accountOptions = [
            { value: '6210', label: 'Meals' },
            { value: '1150', label: 'Peko Corporate Card' },
        ];
        const overrides = cardColumnOverrides(CARD);

        overrides.debit!.render(row(), cells);
        expect(cells.select).toHaveBeenLastCalledWith(
            expect.anything(),
            'debitAccountId',
            [{ value: '6210', label: 'Meals' }],
            'Select expense account',
            true
        );

        overrides.credit!.render(refund(), cells);
        expect(cells.select).toHaveBeenLastCalledWith(
            expect.anything(),
            'creditAccountId',
            [{ value: '6210', label: 'Meals' }],
            'Select expense account',
            true
        );
    });
});
