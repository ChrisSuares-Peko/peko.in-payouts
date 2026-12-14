import { Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { GenericColumn } from '@components/atomic/GenericTable';

import { accountingLedgerPath } from '../../config/ledgerPaths';
import {
    PostpaidAccountStatus,
    PostpaidCustomerRow,
    PostpaidSettledFilter,
} from '../../types/postpaidCustomers';
import { PillMeta } from '../../utils/commission';
import StatusPill from '../common/StatusPill';
import { amountCell } from '../ledgers/vendorColumns';

export const POSTPAID_CUSTOMERS_SCREEN = 'Postpaid Customers';

export const POSTPAID_CUSTOMERS_INTRO =
    'Every company on Peko Postpaid, with the credit limit they were given, the bills they have closed and what they still owe. Outstanding is what the company owes right now, net of any payment made in advance; Billed & Unpaid and Unbilled Spend add up to it before that credit is taken off. Bills Closed and Amount Settled are for the dates chosen; every other figure is as it stands now.';

export const POSTPAID_CUSTOMER_LABELS = {
    subscriber: 'Subscriber',
    status: 'Status',
    creditLimit: 'Credit Limit',
    closedCount: 'Bills Closed',
    settledAmount: 'Amount Settled',
    billedUnpaid: 'Billed & Unpaid',
    unbilledSpend: 'Unbilled Spend',
    advanceCredit: 'Advance Credit',
    outstanding: 'Outstanding',
};

export const POSTPAID_STATUS_OPTIONS: { value: PostpaidAccountStatus; label: string }[] = [
    { value: 'active', label: 'Active' },
    { value: 'frozen', label: 'Frozen' },
    { value: 'suspended', label: 'Suspended' },
    { value: 'closed', label: 'Closed' },
];

export const POSTPAID_SETTLED_OPTIONS: { value: PostpaidSettledFilter; label: string }[] = [
    { value: 'outstanding', label: 'Owes something' },
    { value: 'settled', label: 'Owes nothing' },
];

const STATUS_PILLS: Record<PostpaidAccountStatus, PillMeta> = {
    active: { label: 'Active', tone: 'success' },
    frozen: { label: 'Frozen', tone: 'warning' },
    suspended: { label: 'Suspended', tone: 'danger' },
    closed: { label: 'Closed', tone: 'neutral' },
};

export const postpaidAccountPill = (status: PostpaidAccountStatus): PillMeta =>
    STATUS_PILLS[status] || { label: status, tone: 'neutral' };

export const postpaidCustomerCell = (row: PostpaidCustomerRow) => {
    const label = row.name || row.username || `Company ${row.corporateId}`;
    return (
        <Flex vertical>
            {row.credentialId ? (
                <Link
                    to={accountingLedgerPath('subscribers', String(row.credentialId), 'postpaid')}
                >
                    {label}
                </Link>
            ) : (
                <Typography.Text>{label}</Typography.Text>
            )}
            {row.username && (
                <Typography.Text className="text-xs text-textBody">{row.username}</Typography.Text>
            )}
        </Flex>
    );
};

export const postpaidCustomerColumns = (): GenericColumn<PostpaidCustomerRow>[] => [
    {
        title: POSTPAID_CUSTOMER_LABELS.subscriber,
        key: 'subscriber',
        width: 240,
        render: (_, row) => postpaidCustomerCell(row),
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.status,
        key: 'status',
        width: 130,
        render: (_, row) => <StatusPill {...postpaidAccountPill(row.status)} />,
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.creditLimit,
        key: 'creditLimit',
        width: 140,
        render: (_, row) => amountCell(row.creditLimit),
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.closedCount,
        key: 'closedCount',
        width: 120,
        render: (_, row) => row.closedCount,
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.settledAmount,
        key: 'settledAmount',
        width: 150,
        render: (_, row) => amountCell(row.settledAmount),
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.billedUnpaid,
        key: 'billedUnpaid',
        width: 150,
        render: (_, row) => amountCell(row.billedUnpaid),
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.unbilledSpend,
        key: 'unbilledSpend',
        width: 150,
        render: (_, row) => amountCell(row.unbilledSpend),
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.advanceCredit,
        key: 'advanceCredit',
        width: 150,
        render: (_, row) => amountCell(row.advanceCredit),
    },
    {
        title: POSTPAID_CUSTOMER_LABELS.outstanding,
        key: 'outstanding',
        width: 150,
        neverFold: true,
        render: (_, row) => amountCell(row.outstanding),
    },
];
