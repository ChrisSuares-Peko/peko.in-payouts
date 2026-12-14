import { Flex, Tag } from 'antd';
import type { SortOrder } from 'antd/es/table/interface';

import { GenericColumns } from '@components/atomic/GenericTable';

import { CustomerMeasure, CustomerStatus, ServiceCustomer } from '../../types';
import { lastOrderLabel, shareLabel } from '../../utils/customers';
import { formatCompactINR } from '../../utils/format';
import { MEASURE_TEXT } from '../../utils/services';

const STATUS_CLASS: Record<CustomerStatus, string> = {
    Active: '!bg-brandColor/5 !text-textGray',
    'At risk': '!bg-brandColor !text-white',
    Lapsed: '!bg-brandColor/25 !text-textPrimary',
    Lost: '!bg-borderGray !text-textGray',
};

const HIGHEST_FIRST: SortOrder[] = ['descend', 'ascend'];

type CustomerSorter = (a: ServiceCustomer, b: ServiceCustomer) => number;

const byLastOrder: CustomerSorter = (a, b) => a.lastOrder.localeCompare(b.lastOrder);

const CustomerStatusTag = ({ status }: { status: CustomerStatus }) => (
    <Tag
        bordered={false}
        className={`!m-0 !w-[72px] !rounded-full !px-0 !text-center !text-[11px] !font-semibold !leading-5 ${STATUS_CLASS[status]}`}
    >
        {status}
    </Tag>
);

interface CustomerColumnOptions {
    sortable: boolean;
    rankBadge: boolean;
}

export const customerColumns = (
    measure: CustomerMeasure,
    { sortable, rankBadge }: CustomerColumnOptions
): GenericColumns<ServiceCustomer> => {
    const sorting = (sorter: CustomerSorter, highestFirst = false) =>
        sortable ? { sorter, ...(highestFirst ? { sortDirections: HIGHEST_FIRST } : {}) } : {};

    return [
        {
            title: '#',
            dataIndex: 'rank',
            key: 'rank',
            width: 56,
            neverFold: true,
            ...sorting((a, b) => a.rank - b.rank),
            render: (rank: number) =>
                rankBadge ? (
                    <Flex
                        align="center"
                        justify="center"
                        className="size-6 rounded-full bg-brandColor text-xs font-semibold text-white"
                    >
                        {rank}
                    </Flex>
                ) : (
                    <span className="text-textGray">{rank}</span>
                ),
        },
        {
            title: 'Customer',
            dataIndex: 'name',
            key: 'name',
            width: 240,
            neverFold: true,
            ellipsis: { showTitle: true },
            ...sorting((a, b) => a.name.localeCompare(b.name)),
            render: (name: string) => <span className="font-semibold">{name}</span>,
        },
        {
            title: 'Source',
            dataIndex: 'source',
            key: 'source',
            width: 110,
            ...sorting((a, b) => a.source.localeCompare(b.source)),
            render: (source: string) => <span className="text-textGray">{source}</span>,
        },
        {
            title: MEASURE_TEXT[measure].amount,
            dataIndex: 'amount',
            key: 'amount',
            width: 120,
            align: 'right',
            neverFold: true,
            ...sorting((a, b) => a.amount - b.amount, true),
            ...(sortable ? { defaultSortOrder: 'descend' as const } : {}),
            render: (amount: number) => (
                <span className="font-semibold">{formatCompactINR(amount)}</span>
            ),
        },
        {
            title: 'Share',
            dataIndex: 'sharePct',
            key: 'sharePct',
            width: 100,
            align: 'right',
            ...sorting((a, b) => a.sharePct - b.sharePct, true),
            render: (sharePct: number) => (
                <span className="text-textGray">{shareLabel(sharePct)}</span>
            ),
        },
        {
            title: 'Last order',
            dataIndex: 'lastOrder',
            key: 'lastOrder',
            width: 136,
            align: 'right',
            ...sorting(byLastOrder, true),
            render: (lastOrder: string) => (
                <span className="whitespace-nowrap text-textGray">{lastOrderLabel(lastOrder)}</span>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 104,
            align: 'center',
            ...sorting(byLastOrder, true),
            render: (status: CustomerStatus) => <CustomerStatusTag status={status} />,
        },
    ];
};
