import { useCallback, useEffect, useMemo, useState } from 'react';

import { EyeOutlined } from '@ant-design/icons';
import { Button, Pagination } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import { withFaqTitles } from '@src/domains/admin/accounting/faq/FaqHint';
import { useAppSelector } from '@src/hooks/store';

import PostpaidBillDrawer from './PostpaidBillDrawer';
import { POSTPAID_VIEW_COPY, postpaidBillColumns } from './postpaidColumns';
import { downloadPostpaidList } from '../../../api/subscriberPostpaid';
import useFileExport from '../../../hooks/useFileExport';
import { usePostpaidBills } from '../../../hooks/useSubscriberPostpaid';
import { ExportFormat } from '../../../types/export';
import { PostpaidBillEntry } from '../../../types/subscriberPostpaid';
import ExportButtons from '../../common/ExportButtons';
import TabHeader from '../../serviceDetail/TabHeader';

const PAGE_SIZE = 10;

type PostpaidBillsTabProps = {
    credentialId: string;
    subscriberName: string;
    range: { from: string; to: string };
};

const PostpaidBillsTab = ({ credentialId, subscriberName, range }: PostpaidBillsTabProps) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [page, setPage] = useState(1);
    const [openMonth, setOpenMonth] = useState<string | null>(null);
    const copy = POSTPAID_VIEW_COPY.bills;

    useEffect(() => {
        setPage(1);
    }, [range.from, range.to]);

    const filters = useMemo(
        () => ({ page, itemsPerPage: PAGE_SIZE, from: range.from, to: range.to }),
        [page, range.from, range.to]
    );
    const { rows, count, isLoading } = usePostpaidBills(credentialId, filters);

    const download = useCallback(
        (format: ExportFormat) =>
            downloadPostpaidList({
                userId: id,
                userType: role,
                credentialId,
                list: 'bills',
                format,
                from: range.from,
                to: range.to,
            }),
        [id, role, credentialId, range.from, range.to]
    );
    const { exportingFormat, exportAs } = useFileExport(
        download,
        `${subscriberName} ${copy.title} ${range.from} to ${range.to}`
    );

    const actions = (row: PostpaidBillEntry) => (
        <Button
            size="small"
            aria-label={`Open the Postpaid bill for ${row.billMonth}`}
            icon={<EyeOutlined />}
            onClick={() => setOpenMonth(row.billMonth)}
        >
            View
        </Button>
    );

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
            <GenericTable
                rowKey="id"
                columns={withFaqTitles(postpaidBillColumns(actions), 'Subscribers', copy.title)}
                dataSource={rows}
                loading={isLoading}
                pagination={false}
                locale={{ emptyText: 'Postpaid issued no bill for a period ending in this range.' }}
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
            <PostpaidBillDrawer
                credentialId={credentialId}
                subscriberName={subscriberName}
                billMonth={openMonth}
                onClose={() => setOpenMonth(null)}
            />
        </div>
    );
};

export default PostpaidBillsTab;
