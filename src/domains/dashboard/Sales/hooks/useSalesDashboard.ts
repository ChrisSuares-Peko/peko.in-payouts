import { useCallback, useEffect, useState } from 'react';

import { getKybStatus } from '@domains/dashboard/paymentLinks/api';
import { useAppSelector } from '@src/hooks/store';

import { getRecentTransactions, getSalesDashboard } from '../api/dashboard';
import { RecentTransactionItem, SalesDashboardData } from '../types/dashboard';

const useSalesDashboard = () => {
    const { id: userId, role: userType } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<SalesDashboardData | null>(null);
    const [recentTransactions, setRecentTransactions] = useState<RecentTransactionItem[]>([]);
    const [recentTransactionsTotal, setRecentTransactionsTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isOnboarded, setIsOnboarded] = useState(false);

    const fetchDashboard = useCallback(async () => {
        setIsLoading(true);
        const [dashboardResp, transactionsResp, kybStatus] = await Promise.all([
            getSalesDashboard({ userId, userType }),
            getRecentTransactions({ userId, userType, page: 1, itemsPerPage: 5 }),
            getKybStatus({ userId, userType }),
        ]);
        if (dashboardResp) setData(dashboardResp);
        if (transactionsResp) {
            setRecentTransactions(transactionsResp.recentTransactions);
            setRecentTransactionsTotal(transactionsResp.recordsTotal);
        }
        setIsOnboarded(!!kybStatus && kybStatus.status === 'VERIFIED');
        setIsLoading(false);
    }, [userId, userType]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    return {
        data,
        recentTransactions,
        recentTransactionsTotal,
        isLoading,
        isOnboarded,
        refresh: fetchDashboard,
    };
};

export default useSalesDashboard;
