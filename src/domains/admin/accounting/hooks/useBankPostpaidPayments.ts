import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import useFileExport from './useFileExport';
import { downloadBankPostpaidPayments, getBankPostpaidPayments } from '../api/bankPostpaidPayments';
import { BANKS_LEDGER_LABEL } from '../config/ledgerPaths';
import { ExportFormat } from '../types/export';
import { BankPostpaidFilters, PostpaidJournalEntry } from '../types/postpaidJournals';

export const useBankPostpaidPayments = (filters: BankPostpaidFilters) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<PostpaidJournalEntry[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const load = useCallback(async () => {
        setIsLoading(true);
        const data = await getBankPostpaidPayments({ userId: id, userType: role, ...filters });
        setRows(data ? data.entries : []);
        setCount(data ? data.recordsTotal : 0);
        setIsLoading(false);
    }, [id, role, filters]);

    useEffect(() => {
        load();
    }, [load]);

    return { rows, count, isLoading };
};

export const useBankPostpaidExport = (
    filters: Omit<BankPostpaidFilters, 'page' | 'itemsPerPage'>
) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { from, to, searchText, status, bankAccountId } = filters;

    const download = useCallback(
        (format: ExportFormat) =>
            downloadBankPostpaidPayments({
                userId: id,
                userType: role,
                format,
                from,
                to,
                searchText,
                status,
                bankAccountId,
            }),
        [id, role, from, to, searchText, status, bankAccountId]
    );

    return useFileExport(download, `${BANKS_LEDGER_LABEL} Postpaid Bill Payments ${from} to ${to}`);
};
