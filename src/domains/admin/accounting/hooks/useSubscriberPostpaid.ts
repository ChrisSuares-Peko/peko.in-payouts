import { useCallback, useEffect, useState } from 'react';

import { UserPayload } from '@customtypes/general';
import { useAppSelector } from '@src/hooks/store';

import {
    getPostpaidBill,
    getPostpaidBills,
    getPostpaidTransactions,
} from '../api/subscriberPostpaid';
import { SubscriberTransactionEntry } from '../types/subscriberLedger';
import {
    PostpaidBillEntry,
    PostpaidBillStatement,
    PostpaidListFilters,
} from '../types/subscriberPostpaid';

type ListLoader<T> = (
    payload: UserPayload & { credentialId: string } & PostpaidListFilters
) => Promise<{ entries: T[]; recordsTotal: number } | false>;

const usePostpaidList = <T>(
    loader: ListLoader<T>,
    credentialId: string,
    filters: PostpaidListFilters
) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [rows, setRows] = useState<T[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const load = useCallback(async () => {
        setIsLoading(true);
        const data = await loader({ userId: id, userType: role, credentialId, ...filters });
        setRows(data ? data.entries : []);
        setCount(data ? data.recordsTotal : 0);
        setFailed(!data);
        setIsLoading(false);
    }, [loader, id, role, credentialId, filters]);

    useEffect(() => {
        load();
    }, [load]);

    return { rows, count, isLoading, failed };
};

export const usePostpaidTransactions = (credentialId: string, filters: PostpaidListFilters) =>
    usePostpaidList<SubscriberTransactionEntry>(getPostpaidTransactions, credentialId, filters);

export const usePostpaidBills = (credentialId: string, filters: PostpaidListFilters) =>
    usePostpaidList<PostpaidBillEntry>(getPostpaidBills, credentialId, filters);

export const usePostpaidBill = (credentialId: string, billMonth: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [statement, setStatement] = useState<PostpaidBillStatement | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!billMonth) {
            setStatement(null);
            return undefined;
        }
        let active = true;
        setIsLoading(true);
        getPostpaidBill({ userId: id, userType: role, credentialId, billMonth }).then(data => {
            if (!active) return;
            setStatement(data ? data.statement : null);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [id, role, credentialId, billMonth]);

    return { statement, isLoading };
};
