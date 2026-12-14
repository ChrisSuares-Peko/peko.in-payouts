import { useCallback, useEffect, useMemo, useState } from 'react';

import { DatePicker, Flex, Pagination, Typography } from 'antd';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import usePartnersForCorporate from '@src/domains/admin/users/hooks/usePartnersForCorporate';
import { useAppSelector } from '@src/hooks/store';
import useDebounceSearch from '@src/hooks/useDebounceSearch';

import { downloadPostpaidCustomers } from '../api/postpaidCustomers';
import ExportButtons from '../components/common/ExportButtons';
import LedgerFilterBar from '../components/common/LedgerFilterBar';
import { PEKO_DEFAULT_PARTNER } from '../components/ledgers/subscriberColumns';
import {
    POSTPAID_CUSTOMERS_INTRO,
    POSTPAID_CUSTOMERS_SCREEN,
    POSTPAID_SETTLED_OPTIONS,
    POSTPAID_STATUS_OPTIONS,
    postpaidCustomerColumns,
} from '../components/postpaidCustomers/postpaidCustomerColumns';
import { withFaqTitles } from '../faq/FaqHint';
import useFileExport from '../hooks/useFileExport';
import { usePostpaidCustomers } from '../hooks/usePostpaidCustomers';
import { ExportFormat } from '../types/export';
import { PostpaidAccountStatus, PostpaidSettledFilter } from '../types/postpaidCustomers';
import { formatInr } from '../utils/commission';

const PAGE_SIZE = 10;
const DATE_FORMAT = 'YYYY-MM-DD';

const settledFrom = (value: string | null): PostpaidSettledFilter | undefined =>
    value === 'settled' || value === 'outstanding' ? value : undefined;

// Reached only from the three Postpaid cards on the accounting dashboard; the card that was
// clicked seeds the "owes something / owes nothing" filter through the query string.
const PostpaidCustomers = () => {
    const [searchParams] = useSearchParams();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { partnerData } = usePartnersForCorporate('');

    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<PostpaidAccountStatus | undefined>();
    const [settled, setSettled] = useState<PostpaidSettledFilter | undefined>(
        settledFrom(searchParams.get('settled'))
    );
    const [partnerId, setPartnerId] = useState<string | undefined>();
    const [query, setQuery] = useState({ searchText: '' });
    const { searchText, updateSearchText } = useDebounceSearch(setQuery);
    const [range, setRange] = useState(() => ({
        from: searchParams.get('from') || dayjs().subtract(1, 'month').format(DATE_FORMAT),
        to: searchParams.get('to') || dayjs().format(DATE_FORMAT),
    }));

    useEffect(() => {
        setPage(1);
    }, [range.from, range.to, query.searchText, status, settled, partnerId]);

    const filters = useMemo(
        () => ({
            page,
            itemsPerPage: PAGE_SIZE,
            from: range.from,
            to: range.to,
            searchText: query.searchText,
            status,
            settled,
            partnerId,
        }),
        [page, range.from, range.to, query.searchText, status, settled, partnerId]
    );
    const { rows, count, totals, isLoading } = usePostpaidCustomers(filters);

    const partnerOptions = useMemo(
        () =>
            (partnerData || []).map(option => ({
                value: String(option.value),
                label: option.value === 'default' ? PEKO_DEFAULT_PARTNER : option.label,
            })),
        [partnerData]
    );

    const download = useCallback(
        (format: ExportFormat) =>
            downloadPostpaidCustomers({
                userId: id,
                userType: role,
                format,
                from: range.from,
                to: range.to,
                searchText: query.searchText,
                status,
                settled,
                partnerId,
            }),
        [id, role, range.from, range.to, query.searchText, status, settled, partnerId]
    );
    const { exportingFormat, exportAs } = useFileExport(
        download,
        `${POSTPAID_CUSTOMERS_SCREEN} ${range.from} to ${range.to}`
    );

    const hasFilter = Boolean(query.searchText || status || settled || partnerId);

    return (
        <Flex vertical gap={16}>
            <Flex justify="space-between" align="flex-start" gap={16} wrap="wrap">
                <Typography.Text className="text-[13px] text-textBody max-w-[640px]">
                    {POSTPAID_CUSTOMERS_INTRO}
                </Typography.Text>
                <DatePicker.RangePicker
                    allowClear={false}
                    format={DATE_FORMAT}
                    value={[dayjs(range.from), dayjs(range.to)]}
                    onChange={values => {
                        if (!values || !values[0] || !values[1]) return;
                        setRange({
                            from: values[0].format(DATE_FORMAT),
                            to: values[1].format(DATE_FORMAT),
                        });
                    }}
                    aria-label="Settlement date range"
                />
            </Flex>
            <LedgerFilterBar
                note={
                    <ExportButtons
                        onExport={exportAs}
                        loadingFormat={exportingFormat}
                        disabled={isLoading || count === 0}
                    />
                }
                selects={[
                    {
                        key: 'status',
                        label: 'Account Status',
                        placeholder: 'All accounts',
                        options: POSTPAID_STATUS_OPTIONS,
                        className: 'w-full sm:w-44',
                        value: status,
                        onChange: value => setStatus(value as PostpaidAccountStatus | undefined),
                    },
                    {
                        key: 'settled',
                        label: 'Outstanding',
                        placeholder: 'Everyone',
                        options: POSTPAID_SETTLED_OPTIONS,
                        className: 'w-full sm:w-44',
                        value: settled,
                        onChange: value => setSettled(value as PostpaidSettledFilter | undefined),
                    },
                    {
                        key: 'partner',
                        label: 'Partner',
                        placeholder: 'All partners',
                        options: partnerOptions,
                        className: 'w-full sm:w-44',
                        value: partnerId,
                        onChange: value => setPartnerId(value || undefined),
                    },
                ]}
                search={{
                    value: searchText,
                    placeholder: 'Search company or Peko ID',
                    onChange: updateSearchText,
                }}
            />
            <Typography.Text className="text-[13px] text-textBody">
                {`${count} customers · Outstanding ${formatInr(totals.outstanding)} · Billed & unpaid ${formatInr(totals.billedUnpaid)} · Unbilled spend ${formatInr(totals.unbilledSpend)}`}
            </Typography.Text>
            <GenericTable
                rowKey="corporateId"
                columns={withFaqTitles(
                    postpaidCustomerColumns(),
                    POSTPAID_CUSTOMERS_SCREEN,
                    'List'
                )}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{
                    emptyText: hasFilter
                        ? 'No Postpaid customers match your search or filters.'
                        : 'No company is on Peko Postpaid yet.',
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
                className="text-end justify-end"
            />
        </Flex>
    );
};

export default PostpaidCustomers;
