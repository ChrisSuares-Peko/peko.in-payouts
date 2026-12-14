import { useCallback, useEffect, useMemo, useState } from 'react';

import { DownloadOutlined } from '@ant-design/icons';
import { Button, Pagination, Tooltip } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import { withFaqTitles } from '@src/domains/admin/accounting/faq/FaqHint';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { showToast } from '@src/slices/apiSlice';

import { POSTPAID_VIEW_COPY, postpaidTransactionColumns } from './postpaidColumns';
import { downloadSubscriberOrderDocument } from '../../../api/subscriberLedger';
import { downloadPostpaidList } from '../../../api/subscriberPostpaid';
import useFileExport from '../../../hooks/useFileExport';
import { usePostpaidTransactions } from '../../../hooks/useSubscriberPostpaid';
import { ExportFormat } from '../../../types/export';
import { SubscriberTransactionEntry } from '../../../types/subscriberLedger';
import ExportButtons from '../../common/ExportButtons';
import LedgerFilterBar from '../../common/LedgerFilterBar';
import TabHeader from '../../serviceDetail/TabHeader';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: 'success', label: 'Success' },
    { value: 'refunded', label: 'Refunded' },
    { value: 'failed', label: 'Failed' },
];

type PostpaidTransactionsTabProps = {
    credentialId: string;
    subscriberName: string;
    range: { from: string; to: string };
};

const PostpaidTransactionsTab = ({
    credentialId,
    subscriberName,
    range,
}: PostpaidTransactionsTabProps) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<string | undefined>();
    const [query, setQuery] = useState({ searchText: '' });
    const [downloading, setDownloading] = useState<number | null>(null);
    const { searchText, updateSearchText } = useDebounceSearch(setQuery);
    const copy = POSTPAID_VIEW_COPY.transactions;

    useEffect(() => {
        setPage(1);
    }, [range.from, range.to, query.searchText, status]);

    const filters = useMemo(
        () => ({
            page,
            itemsPerPage: PAGE_SIZE,
            from: range.from,
            to: range.to,
            ...(query.searchText ? { searchText: query.searchText } : {}),
            ...(status ? { status } : {}),
        }),
        [page, range.from, range.to, query.searchText, status]
    );
    const { rows, count, isLoading } = usePostpaidTransactions(credentialId, filters);

    const download = useCallback(
        (format: ExportFormat) =>
            downloadPostpaidList({
                userId: id,
                userType: role,
                credentialId,
                list: 'transactions',
                format,
                from: range.from,
                to: range.to,
                searchText: query.searchText,
                status,
            }),
        [id, role, credentialId, range.from, range.to, query.searchText, status]
    );
    const { exportingFormat, exportAs } = useFileExport(
        download,
        `${subscriberName} ${copy.title} ${range.from} to ${range.to}`
    );

    const downloadReceipt = async (row: SubscriberTransactionEntry) => {
        setDownloading(row.id);
        const blob = await downloadSubscriberOrderDocument({
            userId: id,
            userType: role,
            credentialId,
            orderId: row.id,
            document: 'receipt',
        });
        setDownloading(null);
        if (!blob) {
            dispatch(
                showToast({ description: 'Could not download the receipt', variant: 'error' })
            );
            return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${subscriberName} Receipt ${row.corporateTxnId}.pdf`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    const actions = (row: SubscriberTransactionEntry) =>
        row.receiptAvailable ? (
            <Tooltip title="Download the payment receipt as it was issued">
                <Button
                    size="small"
                    aria-label={`Download Receipt for ${row.corporateTxnId}`}
                    icon={<DownloadOutlined />}
                    loading={downloading === row.id}
                    onClick={() => downloadReceipt(row)}
                >
                    Receipt
                </Button>
            </Tooltip>
        ) : null;

    return (
        <div>
            <TabHeader
                title={copy.title}
                description={copy.description(subscriberName)}
                action={
                    <ExportButtons
                        onExport={exportAs}
                        loadingFormat={exportingFormat}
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
                        options: STATUS_OPTIONS,
                        className: 'w-full sm:w-44',
                        value: status,
                        onChange: setStatus,
                    },
                ]}
                search={{
                    value: searchText,
                    placeholder: 'Search reference or service',
                    onChange: updateSearchText,
                }}
            />
            <GenericTable
                rowKey="id"
                columns={withFaqTitles(
                    postpaidTransactionColumns(actions),
                    'Subscribers',
                    copy.title
                )}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{ emptyText: 'No orders were paid from Postpaid in this period.' }}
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

export default PostpaidTransactionsTab;
