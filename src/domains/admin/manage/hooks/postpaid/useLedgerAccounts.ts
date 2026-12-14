import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAllChartofAccounts } from '../../../settings/api/chartOfAccount';
import { LedgerAccountChoice } from '../../types/postpaid/settings';

const BANK_ACCOUNT_TYPE = 'bank';
const ALL_ACCOUNTS = 1000;

const useLedgerAccounts = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [accounts, setAccounts] = useState<LedgerAccountChoice[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;
        const load = async () => {
            const res = await getAllChartofAccounts({
                userId: id,
                userType: role,
                page: 1,
                itemsPerPage: ALL_ACCOUNTS,
                searchText: '',
                sort: 'ASC',
                sortField: 'account_name',
            });
            if (!active) return;
            const rows = res ? res.data : [];
            setAccounts(
                rows
                    .filter(
                        row => row.account_type === BANK_ACCOUNT_TYPE && row.provider_account_id
                    )
                    .map(row => ({ id: String(row.provider_account_id), name: row.account_name }))
            );
            setIsLoading(false);
        };
        load();
        return () => {
            active = false;
        };
    }, [role, id]);

    return { accounts, isLoading };
};

export default useLedgerAccounts;
