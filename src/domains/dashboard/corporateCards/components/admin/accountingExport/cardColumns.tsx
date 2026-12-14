import { Flex, Typography } from 'antd';

import CardTransactionCell from './CardTransactionCell';
import {
    ColumnOverrides,
    ColumnSpec,
} from '../../../../Reports/accountingExport/components/workspace/columns';
import { CardAccount, ExportRow } from '../../../../Reports/accountingExport/types';
import { coaField } from '../../../../Reports/accountingExport/utils/mapping';

const { Text } = Typography;

const required = (label: string) => (
    <span>
        <span className="text-danger">*</span> {label}
    </span>
);

export const expenseOptionsFor = <T extends { value: string }>(
    options: T[],
    cardAccount: CardAccount | null
) => (cardAccount ? options.filter(option => option.value !== cardAccount.id) : options);

const cardAccountCell = (row: ExportRow, cardAccount: CardAccount | null) => {
    if (!row.exportable) return <Text className="text-textGreyLight">—</Text>;
    if (!cardAccount) return <Text className="text-warning">Not set</Text>;
    return (
        <Flex vertical>
            <Text className="text-textHeadings">{cardAccount.name}</Text>
            <Text className="text-xs text-textBody">
                {row.direction === 'OUT' ? 'Paid through' : 'Refunded to'}
            </Text>
        </Flex>
    );
};

const sideColumn = (
    field: 'debitAccountId' | 'creditAccountId',
    title: string,
    cardAccount: CardAccount | null
): ColumnSpec => ({
    title: required(title),
    width: 240,
    render: (row, cells) =>
        coaField(row) === field
            ? cells.select(
                  row,
                  field,
                  expenseOptionsFor(cells.accountOptions, cardAccount),
                  'Select expense account',
                  true
              )
            : cardAccountCell(row, cardAccount),
});

export const cardColumnOverrides = (cardAccount: CardAccount | null): ColumnOverrides => ({
    transaction: row => <CardTransactionCell row={row} />,
    debit: sideColumn('debitAccountId', 'Debit account', cardAccount),
    credit: sideColumn('creditAccountId', 'Credit account', cardAccount),
});
