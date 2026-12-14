import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import useFileExport from './useFileExport';
import {
    downloadBankTransferTransactions,
    getBankTransferLedger,
    getBankTransferTransactions,
} from '../api/paymentGatewayLedger';
import { BANKS_LEDGER_LABEL } from '../config/ledgerPaths';
import { ExportFormat } from '../types/export';
import {
    BankTransferDetailResponse,
    BankTransferTabFilters,
    BankTransferTransactionEntry,
} from '../types/paymentGatewayLedger';

export const useBankTransferSummary = (range?: { from: string; to: string }) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<BankTransferDetailResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const firstLoad = useRef(true);
    const from = range ? range.from : undefined;
    const to = range ? range.to : undefined;

    const load = useCallback(
        async (showSpinner: boolean) => {
            if (showSpinner) setIsLoading(true);
            const result = await getBankTransferLedger({ userId: id, userType: role, from, to });
            setData(result || null);
            setIsLoading(false);
        },
        [id, role, from, to]
    );

    // The spinner shows only the first time, so a date change refetches without unmounting the
    // table underneath it.
    useEffect(() => {
        load(firstLoad.current);
        firstLoad.current = false;
    }, [load]);

    const refetch = useCallback(() => load(false), [load]);

    return {
        bank: data ? data.bank : null,
        summary: data ? data.summary : null,
        isLoading,
        failed: !isLoading && data === null,
        refetch,
    };
};

export const useBankTransferTransactions = (filters: BankTransferTabFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<BankTransferTransactionEntry[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const load = useCallback(async () => {
        setIsLoading(true);
        const data = await getBankTransferTransactions({ userId: id, userType: role, ...filters });
        setRows(data ? data.entries : []);
        setCount(data ? data.recordsTotal : 0);
        setIsLoading(false);
    }, [id, role, filters]);

    useEffect(() => {
        load();
    }, [load]);

    return { rows, count, isLoading, refetch: load };
};

export const useBankTransferExport = (filters: {
    from: string;
    to: string;
    searchText?: string;
    status?: string;
    bankAccountId?: string;
}) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { from, to, searchText, status, bankAccountId } = filters;

    const download = useCallback(
        (format: ExportFormat) =>
            downloadBankTransferTransactions({
                userId: id,
                userType: role,
                from,
                to,
                searchText: searchText || undefined,
                status: status || undefined,
                bankAccountId: bankAccountId || undefined,
                format,
            }),
        [id, role, from, to, searchText, status, bankAccountId]
    );

    return useFileExport(download, `${BANKS_LEDGER_LABEL} Transactions ${from} to ${to}`);
};
