import { useEffect, useMemo, useState } from 'react';

import { Pagination } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import useDebounceSearch from '@src/hooks/useDebounceSearch';

import { BANK_POSTPAID_TAB_COPY, bankPostpaidColumns } from './bankPostpaidColumns';
import { withFaqTitles } from '../../faq/FaqHint';
import {
    useBankPostpaidExport,
    useBankPostpaidPayments,
} from '../../hooks/useBankPostpaidPayments';
import { BankTransferAccount } from '../../types/paymentGatewayLedger';
import { BankPostpaidFilters, PostpaidJournalStatus } from '../../types/postpaidJournals';
import ExportButtons from '../common/ExportButtons';
import LedgerFilterBar, { FilterChoice } from '../common/LedgerFilterBar';
import { POSTPAID_JOURNAL_STATUS_OPTIONS } from '../postpaidJournals/postpaidJournalColumns';
import TabHeader from '../serviceDetail/TabHeader';

const PAGE_SIZE = 10;

export const BANKS_POSTPAID_FAQ_TAB = 'Banks Postpaid';

export const BANK_POSTPAID_EMPTY_TEXT =
    'No Postpaid bills were paid by bank transfer in this period.';
export const BANK_POSTPAID_FILTERED_EMPTY_TEXT =
    'No Postpaid bill payments match your search or filter.';

type Props = {
    range: { from: string; to: string };
    accounts: BankTransferAccount[];
};

const BankPostpaidTabPanel = ({ range, accounts }: Props) => {
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState({ searchText: '' });
    const search = useDebounceSearch(setQuery);
    const [status, setStatus] = useState<PostpaidJournalStatus | undefined>();
    const [bankAccountId, setBankAccountId] = useState<string | undefined>();

    useEffect(() => {
        setPage(1);
    }, [range.from, range.to, query.searchText, status, bankAccountId]);

    const filters = useMemo<BankPostpaidFilters>(
        () => ({
            page,
            itemsPerPage: PAGE_SIZE,
            from: range.from,
            to: range.to,
            searchText: query.searchText,
            status,
            bankAccountId,
        }),
        [page, range.from, range.to, query.searchText, status, bankAccountId]
    );

    const { rows, count, isLoading } = useBankPostpaidPayments(filters);
    const exporting = useBankPostpaidExport({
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
                title={BANK_POSTPAID_TAB_COPY.title}
                description={BANK_POSTPAID_TAB_COPY.description}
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
                        label: 'Journal Status',
                        placeholder: 'All entries',
                        options: POSTPAID_JOURNAL_STATUS_OPTIONS,
                        value: status,
                        onChange: value => setStatus(value as PostpaidJournalStatus | undefined),
                        className: 'w-full sm:w-48',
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
                    placeholder: 'Search payment, bank reference or subscriber',
                    onChange: search.updateSearchText,
                }}
            />
            <GenericTable
                rowKey="paymentId"
                columns={withFaqTitles(
                    bankPostpaidColumns,
                    'Payment Gateways',
                    BANKS_POSTPAID_FAQ_TAB
                )}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{
                    emptyText: filtered
                        ? BANK_POSTPAID_FILTERED_EMPTY_TEXT
                        : BANK_POSTPAID_EMPTY_TEXT,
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

export default BankPostpaidTabPanel;
