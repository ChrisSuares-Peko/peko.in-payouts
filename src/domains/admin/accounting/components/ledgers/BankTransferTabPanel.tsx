import { useEffect, useMemo, useState } from 'react';

import { Pagination } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import useDebounceSearch from '@src/hooks/useDebounceSearch';

import { BANK_TRANSFER_TAB_COPY, bankTransactionColumns } from './bankTransferColumns';
import { withFaqTitles } from '../../faq/FaqHint';
import {
    useBankTransferExport,
    useBankTransferTransactions,
} from '../../hooks/useBankTransferLedger';
import { BankTransferAccount, BankTransferTabFilters } from '../../types/paymentGatewayLedger';
import ExportButtons from '../common/ExportButtons';
import LedgerFilterBar, { FilterChoice } from '../common/LedgerFilterBar';
import TabHeader from '../serviceDetail/TabHeader';

const PAGE_SIZE = 10;

export const BANKS_FAQ_TAB = 'Banks';

export const BANK_TRANSFER_EMPTY_TEXT = 'No bank transfers in this period.';
export const BANK_TRANSFER_FILTERED_EMPTY_TEXT = 'No bank transfers match your search or filter.';

// Each status is a name the table's Status pill uses, read from the order's own status.
const ORDER_STATUS_CHOICES: FilterChoice[] = [
    { value: 'success', label: 'Success' },
    { value: 'refunded', label: 'Refunded' },
    { value: 'failed', label: 'Failed' },
];

// Only what was chosen goes to the server.
const given = (entries: Record<string, string | undefined>) =>
    Object.fromEntries(Object.entries(entries).filter(([, value]) => value));

type Props = {
    range: { from: string; to: string };
    accounts: BankTransferAccount[];
};

const BankTransferTabPanel = ({ range, accounts }: Props) => {
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState({ searchText: '' });
    const search = useDebounceSearch(setQuery);
    const [status, setStatus] = useState<string | undefined>();
    const [bankAccountId, setBankAccountId] = useState<string | undefined>();

    // A search or a filter can shrink the table below the page an admin is on.
    useEffect(() => {
        setPage(1);
    }, [range.from, range.to, query.searchText, status, bankAccountId]);

    const filters = useMemo<BankTransferTabFilters>(
        () => ({
            page,
            itemsPerPage: PAGE_SIZE,
            from: range.from,
            to: range.to,
            ...given({ searchText: query.searchText, status, bankAccountId }),
        }),
        [page, range.from, range.to, query.searchText, status, bankAccountId]
    );

    const { rows, count, isLoading } = useBankTransferTransactions(filters);
    const exporting = useBankTransferExport({
        ...range,
        searchText: query.searchText,
        status,
        bankAccountId,
    });

    const filtered = Boolean(query.searchText || status || bankAccountId);
    const accountChoices = useMemo<FilterChoice[]>(
        () =>
            accounts.map(account => ({
                value: account.bankAccountId,
                label: account.bankName || account.bankAccountId,
            })),
        [accounts]
    );

    return (
        <div>
            <TabHeader
                title={BANK_TRANSFER_TAB_COPY.title}
                description={BANK_TRANSFER_TAB_COPY.description}
                action={
                    <ExportButtons
                        onExport={exporting.exportAs}
                        loadingFormat={exporting.exportingFormat}
                        disabled={isLoading || count === 0}
                    />
                }
            />
            <LedgerFilterBar
                selects={[
                    {
                        key: 'status',
                        label: 'Status',
                        placeholder: 'All statuses',
                        options: ORDER_STATUS_CHOICES,
                        value: status,
                        onChange: setStatus,
                        className: 'w-full sm:w-44',
                    },
                    {
                        key: 'bankAccount',
                        label: 'Bank account',
                        placeholder: 'All bank accounts',
                        options: accountChoices,
                        value: bankAccountId,
                        onChange: setBankAccountId,
                        className: 'w-full sm:w-60',
                    },
                ]}
                search={{
                    value: search.searchText,
                    placeholder: 'Search txn ID, subscriber, service or bank account',
                    onChange: search.updateSearchText,
                }}
            />
            <GenericTable
                rowKey="id"
                columns={withFaqTitles(bankTransactionColumns, 'Payment Gateways', BANKS_FAQ_TAB)}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{
                    emptyText: filtered
                        ? BANK_TRANSFER_FILTERED_EMPTY_TEXT
                        : BANK_TRANSFER_EMPTY_TEXT,
                }}
                className="rounded-xl border border-solid border-borderCard overflow-hidden"
            />
            <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={count}
                onChange={setPage}
                showSizeChanger={false}
                hideOnSinglePage
                className="mt-4 text-end justify-end"
            />
        </div>
    );
};

export default BankTransferTabPanel;
