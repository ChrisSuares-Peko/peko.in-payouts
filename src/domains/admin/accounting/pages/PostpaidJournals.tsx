import { useCallback, useEffect, useMemo, useState } from 'react';

import { EyeOutlined } from '@ant-design/icons';
import { Button, DatePicker, Flex, Pagination, Typography } from 'antd';
import dayjs from 'dayjs';

import GenericTable from '@components/atomic/GenericTable';
import { useAppSelector } from '@src/hooks/store';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { useFindRolesService } from '@utils/findRolesService';

import { downloadPostpaidJournals } from '../api/postpaidJournals';
import ExportButtons from '../components/common/ExportButtons';
import LedgerFilterBar from '../components/common/LedgerFilterBar';
import {
    POSTPAID_JOURNALS_INTRO,
    POSTPAID_JOURNALS_SCREEN,
    POSTPAID_JOURNAL_STATUS_OPTIONS,
    postpaidJournalColumns,
} from '../components/postpaidJournals/postpaidJournalColumns';
import PostpaidJournalDrawer from '../components/postpaidJournals/PostpaidJournalDrawer';
import { ACCOUNTING_SERVICE_CATEGORY } from '../config/servicePaths';
import { withFaqTitles } from '../faq/FaqHint';
import useFileExport from '../hooks/useFileExport';
import { usePostpaidJournalRetry, usePostpaidJournals } from '../hooks/usePostpaidJournals';
import { ExportFormat } from '../types/export';
import { PostpaidJournalEntry, PostpaidJournalStatus } from '../types/postpaidJournals';

const PAGE_SIZE = 10;
const DATE_FORMAT = 'YYYY-MM-DD';

const PostpaidJournals = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const access = useFindRolesService(
        services?.data,
        POSTPAID_JOURNALS_SCREEN,
        ACCOUNTING_SERVICE_CATEGORY
    );
    const canRetry = Boolean(access?.update);

    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<PostpaidJournalStatus | undefined>();
    const [query, setQuery] = useState({ searchText: '' });
    const { searchText, updateSearchText } = useDebounceSearch(setQuery);
    const [range, setRange] = useState(() => ({
        from: dayjs().subtract(1, 'month').format(DATE_FORMAT),
        to: dayjs().format(DATE_FORMAT),
    }));
    const [openId, setOpenId] = useState<string | null>(null);

    useEffect(() => {
        setPage(1);
    }, [range.from, range.to, query.searchText, status]);

    const filters = useMemo(
        () => ({
            page,
            itemsPerPage: PAGE_SIZE,
            from: range.from,
            to: range.to,
            searchText: query.searchText,
            status,
        }),
        [page, range.from, range.to, query.searchText, status]
    );
    const { rows, count, isLoading, refetch } = usePostpaidJournals(filters);
    const { retryingId, retry } = usePostpaidJournalRetry(refetch);
    const opened = rows.find(row => row.paymentId === openId) || null;

    const download = useCallback(
        (format: ExportFormat) =>
            downloadPostpaidJournals({
                userId: id,
                userType: role,
                format,
                from: range.from,
                to: range.to,
                searchText: query.searchText,
                status,
            }),
        [id, role, range.from, range.to, query.searchText, status]
    );
    const { exportingFormat, exportAs } = useFileExport(
        download,
        `${POSTPAID_JOURNALS_SCREEN} ${range.from} to ${range.to}`
    );

    const actions = (row: PostpaidJournalEntry) => (
        <Button
            size="small"
            icon={<EyeOutlined />}
            aria-label={`View ${row.reference}`}
            onClick={() => setOpenId(row.paymentId)}
        >
            View
        </Button>
    );

    const hasFilter = Boolean(query.searchText || status);

    return (
        <Flex vertical gap={16}>
            <Flex justify="space-between" align="flex-start" gap={16} wrap="wrap">
                <Typography.Text className="text-[13px] text-textBody max-w-[640px]">
                    {POSTPAID_JOURNALS_INTRO}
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
                    aria-label="Value date range"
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
                        label: 'Journal Status',
                        placeholder: 'All entries',
                        options: POSTPAID_JOURNAL_STATUS_OPTIONS,
                        className: 'w-full sm:w-48',
                        value: status,
                        onChange: value => setStatus(value as PostpaidJournalStatus | undefined),
                    },
                ]}
                search={{
                    value: searchText,
                    placeholder: 'Search payment, bank reference or subscriber',
                    onChange: updateSearchText,
                }}
            />
            <GenericTable
                rowKey="paymentId"
                columns={withFaqTitles(
                    postpaidJournalColumns(actions),
                    POSTPAID_JOURNALS_SCREEN,
                    'List'
                )}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{
                    emptyText: hasFilter
                        ? 'No Postpaid payments match your search or filter.'
                        : 'No Postpaid payments were received by bank transfer in this period.',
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
            <PostpaidJournalDrawer
                record={opened}
                canRetry={canRetry}
                retrying={Boolean(opened && retryingId === opened.paymentId)}
                onRetry={row => retry(row.paymentId)}
                onClose={() => setOpenId(null)}
            />
        </Flex>
    );
};

export default PostpaidJournals;
