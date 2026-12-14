import { useEffect, useMemo, useState } from 'react';

import { Button, Flex, Modal, Pagination, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

import GenericTable from '@components/atomic/GenericTable';
import { faqTabOf, withFaqTitles } from '@src/domains/admin/accounting/faq/FaqHint';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { showToast } from '@src/slices/apiSlice';

import BooksMarkCell, { REMOVE_FROM_PORTAL_TEXT } from './BooksMarkCell';
import EntryChangeActions from './EntryChangeActions';
import {
    PAYMENT_GATEWAY_TAB_COPY,
    feeColumns,
    receiptColumns,
    transactionColumns,
} from './paymentGatewayColumns';
import { PaymentGatewayFeeDrawer, PaymentGatewaySettlementDrawer } from './PaymentGatewayEntryDrawers';
import { cashEntryColumns } from './vendorColumns';
import {
    CASH_MODE_OPTIONS,
    CashEntryDrawer,
    CashEntryFormValues,
    DeleteEntryModal,
    VendorOpeningBalanceDrawer,
    VendorOpeningBalanceFormValues,
    VoidEntryDrawer,
    VoidFormValues,
} from './VendorEntryDrawers';
import {
    createPaymentGatewayFee,
    createPaymentGatewayOpeningBalance,
    createPaymentGatewayPayment,
    createPaymentGatewaySettlement,
    deletePaymentGatewayFee,
    deletePaymentGatewayOpeningBalance,
    deletePaymentGatewayPayment,
    deletePaymentGatewaySettlement,
    markPaymentGatewayFeeBooks,
    markPaymentGatewayPaymentBooks,
    markPaymentGatewaySettlementBooks,
    reversePaymentGatewayFee,
    reversePaymentGatewayPayment,
    reversePaymentGatewaySettlement,
    updatePaymentGatewayFee,
    updatePaymentGatewayOpeningBalance,
    updatePaymentGatewayPayment,
    updatePaymentGatewaySettlement,
} from '../../api/paymentGatewayLedger';
import {
    CASH_DATE_KEYS,
    LEDGER_LEAF_BY_KIND,
    LEDGER_TABS,
    LedgerTabKey,
} from '../../config/ledgerPaths';
import { usePaymentGatewayLedgerTab } from '../../hooks/usePaymentGatewayLedger';
import usePaymentGatewayLedgerExport from '../../hooks/usePaymentGatewayLedgerExport';
import {
    PaymentGatewaySettlementEntry,
    PaymentGatewayTabFilters,
    PaymentGatewayTransactionEntry,
} from '../../types/paymentGatewayLedger';
import { CashEntry } from '../../types/vendorLedger';
import { formatInr } from '../../utils/commission';
import { numbered } from '../../utils/text';
import ExportButtons from '../common/ExportButtons';
import LedgerFilterBar, { FilterChoice, MANUAL_STATUS_CHOICES } from '../common/LedgerFilterBar';
import TabHeader from '../serviceDetail/TabHeader';

const NO_PERMISSION = 'Sorry, you do not have permission to perform this action';

const PAGE_SIZE = 10;

const SETTLEMENT_PAGE_SIZE = 5;

const TRANSACTIONS_TABLE = { tab: 'transactions', label: 'Transactions' } as const;
const RECEIVED_TABLE = { tab: 'received', label: 'Received' } as const;
const FEES_TABLE = { tab: 'fees', label: 'Fees Charged' } as const;
const PAYMENTS_TABLE = { tab: 'payments', label: 'Payments' } as const;

// Each status is a name the table's Status pill uses, so a filter never promises a pill the
// table lacks. Transactions reads the order's own status; the other two read the entry.
const ORDER_STATUS_CHOICES: FilterChoice[] = [
    { value: 'success', label: 'Success' },
    { value: 'refunded', label: 'Refunded' },
    { value: 'failed', label: 'Failed' },
];

const RECEIVED_STATUS_CHOICES: FilterChoice[] = [
    { value: 'received', label: 'Received' },
    { value: 'opening', label: 'Opening' },
    { value: 'reversal', label: 'Reversal' },
    { value: 'reversed', label: 'Reversed' },
    { value: 'deleted', label: 'Deleted' },
];

const FEE_STATUS_CHOICES: FilterChoice[] = [
    { value: 'charged', label: 'Charged' },
    { value: 'reversal', label: 'Reversal' },
    { value: 'reversed', label: 'Reversed' },
    { value: 'deleted', label: 'Deleted' },
];

const LIST_EMPTY_TEXT: Partial<Record<LedgerTabKey, string>> = {
    [LEDGER_TABS.transactions]: 'No payments through this gateway in this period.',
    [LEDGER_TABS.payments]: 'Nothing paid to this gateway yet.',
};

const STATUS_FILTER = { key: 'status', label: 'Status', placeholder: 'All statuses' };

const modeFilter = (value: string | undefined, onChange: (value: string | undefined) => void) => ({
    key: 'mode',
    label: 'Mode',
    placeholder: 'All modes',
    options: CASH_MODE_OPTIONS,
    value,
    onChange,
    className: 'w-full sm:w-36',
});

// Only what was chosen goes to the server.
const given = (entries: Record<string, string | undefined>) =>
    Object.fromEntries(Object.entries(entries).filter(([, value]) => value));

const DATE_FORMAT = 'YYYY-MM-DD';

const NO_SLIP = { slipBase64: '', slipName: '', slipFormat: '' };

const EMPTY_ENTRY = {
    amount: '',
    entryDate: dayjs().format(DATE_FORMAT),
    reference: '',
    mode: 'NEFT',
    note: '',
    ...NO_SLIP,
};

// Every gateway entry, a payment included, is dated by entryDate.
const PAYMENT_DATE_KEY = CASH_DATE_KEYS.payment_gateways[LEDGER_TABS.payments];

// A receipt, a fee and a payment are recorded by hand the same way, each on its own tab or table.
type EntryKind = 'receipt' | 'fee' | 'payment';

const ENTRY_NOUN: Record<EntryKind, string> = {
    receipt: 'Receipt',
    fee: 'Fee',
    payment: 'Payment',
};

// A receipt or fee row is a settlement entry; a payment row is a plain cash entry.
type EntryRow = PaymentGatewaySettlementEntry | CashEntry;

type VoidTarget = { kind: EntryKind; id: number; label: string };

const CREATORS = {
    receipt: createPaymentGatewaySettlement,
    fee: createPaymentGatewayFee,
    payment: createPaymentGatewayPayment,
};

const REVERSERS = {
    receipt: reversePaymentGatewaySettlement,
    fee: reversePaymentGatewayFee,
    payment: reversePaymentGatewayPayment,
};

type EditTargetBase = { id: number; label: string; currentDocument: string | null };

type EditTarget =
    | (EditTargetBase & { kind: EntryKind; values: CashEntryFormValues })
    | (EditTargetBase & { kind: 'opening'; values: VendorOpeningBalanceFormValues });

type DeleteTarget = { kind: EntryKind | 'opening'; id: number; label: string };

const DELETERS = {
    receipt: deletePaymentGatewaySettlement,
    fee: deletePaymentGatewayFee,
    payment: deletePaymentGatewayPayment,
    opening: deletePaymentGatewayOpeningBalance,
};

const ENTRY_UPDATERS = {
    receipt: updatePaymentGatewaySettlement,
    fee: updatePaymentGatewayFee,
    payment: updatePaymentGatewayPayment,
};

const slipPayload = (values: { slipBase64: string; slipName: string; slipFormat: string }) =>
    values.slipBase64
        ? {
              slipBase64: values.slipBase64,
              slipName: values.slipName,
              slipFormat: values.slipFormat,
          }
        : {};

const editDate = (value: string | null | undefined) =>
    dayjs(value || undefined).format(DATE_FORMAT);

// Only a receipt row can be the opening balance; the other two kinds never are.
const isOpening = (row: EntryRow) => 'entryKind' in row && row.entryKind === 'OPENING';

const labelOf = (kind: EntryKind, row: EntryRow) =>
    isOpening(row)
        ? 'Opening balance'
        : `${ENTRY_NOUN[kind]} ${row.entryNumber || row.reference || ''}`.trim();

const BOOKS_MARKERS = {
    receipt: markPaymentGatewaySettlementBooks,
    fee: markPaymentGatewayFeeBooks,
    payment: markPaymentGatewayPaymentBooks,
};

const withReversal = (row: { entryType?: string | null }, label: string) =>
    row.entryType === 'REVERSAL' ? `${label} reversal` : label;

type PaymentGatewayTabPanelProps = {
    gatewayId: string;
    gatewayName: string;
    tab: LedgerTabKey;
    range: { from: string; to: string };
    canUpdate: boolean;
    onChanged: () => void;
};

const PaymentGatewayTabPanel = ({
    gatewayId,
    gatewayName,
    tab,
    range,
    canUpdate,
    onChanged,
}: PaymentGatewayTabPanelProps) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [page, setPage] = useState(1);
    const [feePage, setFeePage] = useState(1);
    const [saving, setSaving] = useState(false);
    const [recording, setRecording] = useState<EntryKind | null>(null);
    const [opening, setOpening] = useState(false);
    const [voidTarget, setVoidTarget] = useState<VoidTarget | null>(null);
    const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
    const [marking, setMarking] = useState<string | null>(null);
    const [modal, modalContext] = Modal.useModal();

    const isSettlements = tab === LEDGER_TABS.receivedAndBills;
    const isPayments = tab === LEDGER_TABS.payments;

    // Each table is searched and filtered on its own: the single table of Transactions or
    // Payments, and the two tables of Received & Bills, which share one call but not one search.
    const [listQuery, setListQuery] = useState({ searchText: '' });
    const [receivedQuery, setReceivedQuery] = useState({ searchText: '' });
    const [feeQuery, setFeeQuery] = useState({ searchText: '' });
    const listSearch = useDebounceSearch(setListQuery);
    const receivedSearch = useDebounceSearch(setReceivedQuery);
    const feeSearch = useDebounceSearch(setFeeQuery);
    const [listStatus, setListStatus] = useState<string | undefined>();
    const [listMode, setListMode] = useState<string | undefined>();
    const [receivedStatus, setReceivedStatus] = useState<string | undefined>();
    const [receivedMode, setReceivedMode] = useState<string | undefined>();
    const [feeStatus, setFeeStatus] = useState<string | undefined>();

    const listFiltered = Boolean(listQuery.searchText || listStatus || listMode);
    const receivedFiltered = Boolean(receivedQuery.searchText || receivedStatus || receivedMode);
    const feeFiltered = Boolean(feeQuery.searchText || feeStatus);

    // A search or a filter can shrink a table below the page an admin is on, which would
    // otherwise request a page past the end.
    useEffect(() => {
        setPage(1);
    }, [
        range.from,
        range.to,
        listQuery.searchText,
        listStatus,
        listMode,
        receivedQuery.searchText,
        receivedStatus,
        receivedMode,
    ]);

    useEffect(() => {
        setFeePage(1);
    }, [range.from, range.to, feeQuery.searchText, feeStatus]);

    const filters = useMemo<PaymentGatewayTabFilters>(
        () => ({
            page,
            itemsPerPage: isSettlements ? SETTLEMENT_PAGE_SIZE : PAGE_SIZE,
            from: range.from,
            to: range.to,
            ...(isSettlements
                ? given({
                      searchText: receivedQuery.searchText,
                      status: receivedStatus,
                      mode: receivedMode,
                      feeSearchText: feeQuery.searchText,
                      feeStatus,
                  })
                : given({
                      searchText: listQuery.searchText,
                      status: listStatus,
                      mode: listMode,
                  })),
        }),
        [
            page,
            isSettlements,
            range.from,
            range.to,
            listQuery.searchText,
            listStatus,
            listMode,
            receivedQuery.searchText,
            receivedStatus,
            receivedMode,
            feeQuery.searchText,
            feeStatus,
        ]
    );

    const { rows, count, feeRows, feeCount, card, isLoading, refetch } = usePaymentGatewayLedgerTab(
        gatewayId,
        tab,
        filters,
        feePage
    );

    const listExport = usePaymentGatewayLedgerExport(
        gatewayId,
        gatewayName,
        isPayments ? PAYMENTS_TABLE : TRANSACTIONS_TABLE,
        { ...range, searchText: listQuery.searchText, status: listStatus, mode: listMode }
    );
    const receivedExport = usePaymentGatewayLedgerExport(gatewayId, gatewayName, RECEIVED_TABLE, {
        ...range,
        searchText: receivedQuery.searchText,
        status: receivedStatus,
        mode: receivedMode,
    });
    const feesExport = usePaymentGatewayLedgerExport(gatewayId, gatewayName, FEES_TABLE, {
        ...range,
        searchText: feeQuery.searchText,
        status: feeStatus,
    });

    const copy = PAYMENT_GATEWAY_TAB_COPY[tab];
    const action = LEDGER_LEAF_BY_KIND.payment_gateways.recordActions?.[tab];
    const auth = { userId: id, userType: role, gatewayId };

    const afterWrite = (message: string) => {
        dispatch(showToast({ description: message, variant: 'success' }));
        setRecording(null);
        setOpening(false);
        setVoidTarget(null);
        setEditTarget(null);
        setDeleteTarget(null);
        refetch();
        onChanged();
    };

    const saveOpeningBalance = async (values: VendorOpeningBalanceFormValues) => {
        setSaving(true);
        const result = await createPaymentGatewayOpeningBalance({
            ...auth,
            amount: Number(values.amount) || 0,
            asOfDate: values.asOfDate,
            note: values.note,
            ...(values.slipBase64
                ? {
                      slipBase64: values.slipBase64,
                      slipName: values.slipName,
                      slipFormat: values.slipFormat,
                  }
                : {}),
        });
        setSaving(false);
        if (result) {
            afterWrite(
                `${numbered('Opening balance', result.entryNumber)} of ${formatInr(Number(values.amount) || 0)} set for ${gatewayName}`
            );
        }
    };

    const saveEntry = async (kind: EntryKind, values: CashEntryFormValues) => {
        setSaving(true);
        const result = await CREATORS[kind]({
            ...auth,
            amount: Number(values.amount) || 0,
            entryDate: values.entryDate,
            reference: values.reference,
            mode: values.mode,
            note: values.note,
            ...slipPayload(values),
        });
        setSaving(false);
        if (result) {
            const { entryNumber } = (result as Record<EntryKind, PaymentGatewaySettlementEntry>)[
                kind
            ];
            afterWrite(
                `${numbered(ENTRY_NOUN[kind], entryNumber)} of ${formatInr(Number(values.amount) || 0)} recorded for ${gatewayName}`
            );
        }
    };

    const saveVoid = async (values: VoidFormValues) => {
        if (!voidTarget) return;
        setSaving(true);
        const result = await REVERSERS[voidTarget.kind]({
            ...auth,
            id: voidTarget.id,
            reason: values.reason,
        });
        setSaving(false);
        if (result) afterWrite(`${voidTarget.label} reversed`);
    };

    const changeOf = (values: {
        changeReason?: string;
        slipBase64: string;
        slipName: string;
        slipFormat: string;
    }) => ({ ...auth, changeReason: (values.changeReason || '').trim(), ...slipPayload(values) });

    const saveEntryEdit = async (values: CashEntryFormValues) => {
        if (!editTarget || editTarget.kind === 'opening') return;
        setSaving(true);
        const result = await ENTRY_UPDATERS[editTarget.kind]({
            ...changeOf(values),
            id: editTarget.id,
            amount: Number(values.amount) || 0,
            entryDate: values.entryDate,
            reference: values.reference,
            mode: values.mode,
            note: values.note,
        });
        setSaving(false);
        if (result) afterWrite(`${editTarget.label} updated for ${gatewayName}`);
    };

    const saveOpeningEdit = async (values: VendorOpeningBalanceFormValues) => {
        if (!editTarget) return;
        setSaving(true);
        const result = await updatePaymentGatewayOpeningBalance({
            ...changeOf(values),
            id: editTarget.id,
            amount: Number(values.amount) || 0,
            asOfDate: values.asOfDate,
            note: values.note,
        });
        setSaving(false);
        if (result) afterWrite(`Opening balance updated for ${gatewayName}`);
    };

    const saveDelete = async (values: VoidFormValues) => {
        if (!deleteTarget) return;
        setSaving(true);
        const result = await DELETERS[deleteTarget.kind]({
            ...auth,
            id: deleteTarget.id,
            reason: values.reason,
        });
        setSaving(false);
        if (result) {
            afterWrite(
                `${deleteTarget.label} deleted. Mark it removed from the books to take it off the portal.`
            );
        }
    };

    const sendBooksMark = async (
        kind: EntryKind,
        entryId: number,
        label: string,
        synced: boolean
    ) => {
        setMarking(`${kind}:${entryId}`);
        const result = await BOOKS_MARKERS[kind]({ ...auth, id: entryId, synced });
        setMarking(null);
        if (!result) return;
        if (result.removed) afterWrite(`${label} removed from the portal`);
        else afterWrite(`${label} marked as ${synced ? 'in' : 'not in'} the books`);
    };

    const markBooks =
        (kind: EntryKind, row: { id: number; deleted?: boolean }, label: string) =>
        (synced: boolean) => {
            if (row.deleted && synced) {
                modal.confirm({
                    title: `Remove ${label} from the portal?`,
                    content: REMOVE_FROM_PORTAL_TEXT,
                    okText: 'Remove from portal',
                    okButtonProps: { danger: true },
                    cancelText: 'Keep it',
                    onOk: () => sendBooksMark(kind, row.id, label, true),
                });
                return;
            }
            sendBooksMark(kind, row.id, label, synced);
        };

    const booksCell = (kind: EntryKind, row: { id: number; deleted?: boolean }, label: string) => (
        <BooksMarkCell
            entry={row}
            label={label}
            canUpdate={canUpdate}
            busy={marking === `${kind}:${row.id}`}
            onMark={markBooks(kind, row, label)}
        />
    );

    const entryEditTarget = (row: EntryRow, kind: EntryKind, label: string): EditTarget => {
        const base = { id: row.id, label, currentDocument: row.slipName };
        if (isOpening(row)) {
            return {
                ...base,
                kind: 'opening',
                values: {
                    amount: String(row.amount),
                    asOfDate: editDate(row.entryDate),
                    note: row.note || '',
                    ...NO_SLIP,
                    changeReason: '',
                },
            };
        }
        return {
            ...base,
            kind,
            values: {
                amount: String(row.amount),
                entryDate: editDate(row.entryDate),
                reference: row.reference || '',
                mode: row.mode || 'NEFT',
                note: row.note || '',
                ...NO_SLIP,
                changeReason: '',
            },
        };
    };

    // A reversal row is itself a record; only a live entry can be reversed, and reversing a
    // receipt recorded with its fee takes the fee with it.
    const entryActions = (kind: EntryKind, row: EntryRow) =>
        row.deleted || row.status === 'VOIDED' || row.entryType === 'REVERSAL' ? null : (
            <Flex gap={8} wrap="wrap">
                <EntryChangeActions
                    label={labelOf(kind, row)}
                    canUpdate={canUpdate}
                    changeable={!('settlementId' in row && row.settlementId)}
                    onEdit={() => setEditTarget(entryEditTarget(row, kind, labelOf(kind, row)))}
                    onDelete={() =>
                        setDeleteTarget({
                            kind: isOpening(row) ? 'opening' : kind,
                            id: row.id,
                            label: labelOf(kind, row),
                        })
                    }
                    onReverse={() =>
                        setVoidTarget({ kind, id: row.id, label: labelOf(kind, row) })
                    }
                />
            </Flex>
        );

    return (
        <div>
            {modalContext}
            <TabHeader
                title={copy ? copy.title : ''}
                description={copy ? copy.description(gatewayName) : ''}
                action={
                    isSettlements ? (
                        action && (
                            <Flex gap={8} wrap="wrap">
                                {!card.openingBalanceSet && (
                                    <Tooltip title={canUpdate ? '' : NO_PERMISSION}>
                                        <Button
                                            disabled={!canUpdate}
                                            onClick={() => setOpening(true)}
                                        >
                                            Set opening balance
                                        </Button>
                                    </Tooltip>
                                )}
                                <Tooltip title={canUpdate ? '' : NO_PERMISSION}>
                                    <Button
                                        type="primary"
                                        disabled={!canUpdate}
                                        onClick={() => setRecording('receipt')}
                                    >
                                        {action.label}
                                    </Button>
                                </Tooltip>
                            </Flex>
                        )
                    ) : (
                        <Flex gap={8} wrap="wrap">
                            <ExportButtons
                                onExport={listExport.exportAs}
                                loadingFormat={listExport.exportingFormat}
                                disabled={isLoading || count === 0}
                            />
                            {isPayments && action && (
                                <Tooltip title={canUpdate ? '' : NO_PERMISSION}>
                                    <Button
                                        type="primary"
                                        disabled={!canUpdate}
                                        onClick={() => setRecording('payment')}
                                    >
                                        {action.label}
                                    </Button>
                                </Tooltip>
                            )}
                        </Flex>
                    )
                }
            />

            {isSettlements ? (
                <>
                    <Flex justify="space-between" align="center" className="mb-2">
                        <Typography.Text strong className="text-textHeadings">
                            Received
                        </Typography.Text>
                        <ExportButtons
                            onExport={receivedExport.exportAs}
                            loadingFormat={receivedExport.exportingFormat}
                            disabled={isLoading || count === 0}
                        />
                    </Flex>
                    <LedgerFilterBar
                        selects={[
                            {
                                ...STATUS_FILTER,
                                options: RECEIVED_STATUS_CHOICES,
                                value: receivedStatus,
                                onChange: setReceivedStatus,
                                className: 'w-full sm:w-44',
                            },
                            modeFilter(receivedMode, setReceivedMode),
                        ]}
                        search={{
                            value: receivedSearch.searchText,
                            placeholder: 'Search entry no., reference, note or recorded by',
                            onChange: receivedSearch.updateSearchText,
                        }}
                    />
                    <GenericTable
                        rowKey="id"
                        columns={withFaqTitles(
                            receiptColumns(row => entryActions('receipt', row), row =>
                                booksCell('receipt', row, withReversal(row, labelOf('receipt', row)))
                            ),
                            'Payment Gateways',
                            'Received'
                        )}
                        dataSource={rows as PaymentGatewaySettlementEntry[]}
                        loading={isLoading}
                        pagination={false}
                        locale={{
                            emptyText: receivedFiltered
                                ? 'No receipts match your search or filter.'
                                : 'Nothing received from this gateway yet.',
                        }}
                        className="rounded-xl border border-solid border-borderCard overflow-hidden"
                    />
                    <Pagination
                        current={page}
                        pageSize={SETTLEMENT_PAGE_SIZE}
                        total={count}
                        onChange={setPage}
                        showSizeChanger={false}
                        hideOnSinglePage
                        className="mt-4 text-end justify-end"
                    />

                    <Flex justify="space-between" align="center" className="mt-6 mb-2">
                        <Typography.Text strong className="text-textHeadings">
                            Bills / Fees Charged
                        </Typography.Text>
                        <Flex gap={8} wrap="wrap">
                            <ExportButtons
                                onExport={feesExport.exportAs}
                                loadingFormat={feesExport.exportingFormat}
                                disabled={isLoading || feeCount === 0}
                            />
                            {action && (
                                <Tooltip title={canUpdate ? '' : NO_PERMISSION}>
                                    <Button
                                        type="primary"
                                        disabled={!canUpdate}
                                        onClick={() => setRecording('fee')}
                                    >
                                        Record fee
                                    </Button>
                                </Tooltip>
                            )}
                        </Flex>
                    </Flex>
                    <LedgerFilterBar
                        selects={[
                            {
                                ...STATUS_FILTER,
                                options: FEE_STATUS_CHOICES,
                                value: feeStatus,
                                onChange: setFeeStatus,
                                className: 'w-full sm:w-44',
                            },
                        ]}
                        search={{
                            value: feeSearch.searchText,
                            placeholder: 'Search entry no., reference, note or recorded by',
                            onChange: feeSearch.updateSearchText,
                        }}
                    />
                    <GenericTable
                        rowKey="id"
                        columns={withFaqTitles(
                            feeColumns(row => entryActions('fee', row), row =>
                                booksCell('fee', row, withReversal(row, labelOf('fee', row)))
                            ),
                            'Payment Gateways',
                            'Bills'
                        )}
                        dataSource={feeRows}
                        loading={isLoading}
                        pagination={false}
                        locale={{
                            emptyText: feeFiltered
                                ? 'No charges match your search or filter.'
                                : 'No charges recorded for this gateway yet.',
                        }}
                        className="rounded-xl border border-solid border-borderCard overflow-hidden"
                    />
                    <Pagination
                        current={feePage}
                        pageSize={SETTLEMENT_PAGE_SIZE}
                        total={feeCount}
                        onChange={setFeePage}
                        showSizeChanger={false}
                        hideOnSinglePage
                        className="mt-4 text-end justify-end"
                    />
                </>
            ) : (
                <>
                    <LedgerFilterBar
                        selects={[
                            {
                                ...STATUS_FILTER,
                                options: isPayments ? MANUAL_STATUS_CHOICES : ORDER_STATUS_CHOICES,
                                value: listStatus,
                                onChange: setListStatus,
                                className: 'w-full sm:w-44',
                            },
                            ...(isPayments ? [modeFilter(listMode, setListMode)] : []),
                        ]}
                        search={{
                            value: listSearch.searchText,
                            placeholder: isPayments
                                ? 'Search entry no., reference, note or recorded by'
                                : 'Search txn ID, subscriber or service',
                            onChange: listSearch.updateSearchText,
                        }}
                    />
                    <GenericTable
                        rowKey="id"
                        columns={withFaqTitles(
                            isPayments
                                ? cashEntryColumns(
                                      CASH_DATE_KEYS.payment_gateways[LEDGER_TABS.payments],
                                      row => entryActions('payment', row),
                                      row =>
                                          booksCell(
                                              'payment',
                                              row,
                                              withReversal(row, labelOf('payment', row))
                                          )
                                  )
                                : transactionColumns,
                            'Payment Gateways',
                            faqTabOf(tab)
                        )}
                        dataSource={rows as (PaymentGatewayTransactionEntry | CashEntry)[]}
                        loading={isLoading}
                        pagination={false}
                        locale={{
                            emptyText: listFiltered
                                ? 'No payments match your search or filter.'
                                : LIST_EMPTY_TEXT[tab],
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
                </>
            )}

            {recording === 'receipt' && (
                <PaymentGatewaySettlementDrawer
                    open
                    title={`Record receipt — ${gatewayName}`}
                    isLoading={saving}
                    initialValues={EMPTY_ENTRY}
                    onCancel={() => setRecording(null)}
                    onSubmit={values => saveEntry('receipt', values)}
                />
            )}
            {recording === 'fee' && (
                <PaymentGatewayFeeDrawer
                    open
                    title={`Record fee — ${gatewayName}`}
                    isLoading={saving}
                    initialValues={EMPTY_ENTRY}
                    onCancel={() => setRecording(null)}
                    onSubmit={values => saveEntry('fee', values)}
                />
            )}
            {recording === 'payment' && (
                <CashEntryDrawer
                    open
                    dateKey={PAYMENT_DATE_KEY}
                    noun={ENTRY_NOUN.payment}
                    title={`${action?.label} — ${gatewayName}`}
                    isLoading={saving}
                    initialValues={EMPTY_ENTRY}
                    onCancel={() => setRecording(null)}
                    onSubmit={values => saveEntry('payment', values)}
                />
            )}
            {opening && (
                <VendorOpeningBalanceDrawer
                    open
                    title={`Set opening balance — ${gatewayName}`}
                    isLoading={saving}
                    amountLabel="Still to receive (₹)"
                    initialValues={{
                        amount: '',
                        asOfDate: dayjs().format(DATE_FORMAT),
                        note: '',
                        slipBase64: '',
                        slipName: '',
                        slipFormat: '',
                    }}
                    onCancel={() => setOpening(false)}
                    onSubmit={saveOpeningBalance}
                />
            )}
            {voidTarget && (
                <VoidEntryDrawer
                    open
                    title={`Reverse ${voidTarget.label}`}
                    isLoading={saving}
                    initialValues={{ reason: '' }}
                    onCancel={() => setVoidTarget(null)}
                    onSubmit={saveVoid}
                />
            )}
            {editTarget?.kind === 'receipt' && (
                <PaymentGatewaySettlementDrawer
                    open
                    editing
                    currentDocument={editTarget.currentDocument}
                    title={`Edit ${editTarget.label} — ${gatewayName}`}
                    isLoading={saving}
                    initialValues={editTarget.values}
                    onCancel={() => setEditTarget(null)}
                    onSubmit={saveEntryEdit}
                />
            )}
            {editTarget?.kind === 'fee' && (
                <PaymentGatewayFeeDrawer
                    open
                    editing
                    currentDocument={editTarget.currentDocument}
                    title={`Edit ${editTarget.label} — ${gatewayName}`}
                    isLoading={saving}
                    initialValues={editTarget.values}
                    onCancel={() => setEditTarget(null)}
                    onSubmit={saveEntryEdit}
                />
            )}
            {editTarget?.kind === 'payment' && (
                <CashEntryDrawer
                    open
                    editing
                    dateKey={PAYMENT_DATE_KEY}
                    noun={ENTRY_NOUN.payment}
                    currentDocument={editTarget.currentDocument}
                    title={`Edit ${editTarget.label} — ${gatewayName}`}
                    isLoading={saving}
                    initialValues={editTarget.values}
                    onCancel={() => setEditTarget(null)}
                    onSubmit={saveEntryEdit}
                />
            )}
            {editTarget?.kind === 'opening' && (
                <VendorOpeningBalanceDrawer
                    open
                    editing
                    currentDocument={editTarget.currentDocument}
                    title={`Edit opening balance — ${gatewayName}`}
                    isLoading={saving}
                    amountLabel="Still to receive (₹)"
                    initialValues={editTarget.values}
                    onCancel={() => setEditTarget(null)}
                    onSubmit={saveOpeningEdit}
                />
            )}
            {deleteTarget && (
                <DeleteEntryModal
                    open
                    title={`Delete ${deleteTarget.label}`}
                    isLoading={saving}
                    initialValues={{ reason: '' }}
                    onCancel={() => setDeleteTarget(null)}
                    onSubmit={saveDelete}
                />
            )}
        </div>
    );
};

export default PaymentGatewayTabPanel;
