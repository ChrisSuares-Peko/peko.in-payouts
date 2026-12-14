import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getAllSubscriptions,
    getSubscriptionUsage,
    refreshSubscriptionRefundStatus,
    sendRefundOtp,
    sendSubscriptionRefund,
} from '../api/subscriptionRefund';
import {
    SubscriptionRefundPayload,
    SubscriptionRefundQuery,
    SubscriptionRow,
    UsageRow,
} from '../types/subscriptionRefund';

const useSubscriptionRefund = (payload: SubscriptionRefundQuery) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [refresh, setRefresh] = useState<boolean>(false);
    const [count, setCount] = useState<number>(0);
    const [isLoading, setIsLoading] = useState(true);
    const [loader, setLoader] = useState(false);
    const [otpLoader, setOtpLoader] = useState(false);
    const [tableData, setTableData] = useState<SubscriptionRow[]>([]);
    const [usage, setUsage] = useState<UsageRow[]>([]);
    const [usageLoading, setUsageLoading] = useState(false);

    const getDataFromApi = useCallback(async () => {
        setIsLoading(true);
        const data = await getAllSubscriptions({ userId: id, userType: role, ...payload });
        if (data) {
            setTableData(data.rows);
            setCount(data.count);
        }
        setRefresh(false);
        setIsLoading(false);
    }, [id, payload, role]);

    const fetchUsage = useCallback(
        async (corporateUserId: number | string) => {
            setUsageLoading(true);
            const data = await getSubscriptionUsage({
                userId: id,
                userType: role,
                corporateUserId,
            });
            setUsage(data ? data.usage : []);
            setUsageLoading(false);
        },
        [id, role]
    );

    const sendOtp = useCallback(async (): Promise<boolean> => {
        setOtpLoader(true);
        const data = await sendRefundOtp({ userId: id, userType: role });
        setOtpLoader(false);
        if (data) {
            return true;
        }
        dispatch(showToast({ description: 'Failed to send OTP, try again', variant: 'error' }));
        return false;
    }, [id, role, dispatch]);

    const refundSubscription = useCallback(
        async (payloadData: SubscriptionRefundPayload): Promise<boolean> => {
            setLoader(true);
            const data = await sendSubscriptionRefund({
                userId: id,
                userType: role,
                ...payloadData,
            });
            if (data && data.status) {
                setRefresh(true);
                dispatch(
                    showToast({
                        description: data.message || 'Request processed',
                        variant: 'success',
                    })
                );
                setLoader(false);
                return true;
            }
            if (data) {
                dispatch(
                    showToast({
                        description: data.message || 'Something went wrong, try again',
                        variant: 'error',
                    })
                );
            }
            setLoader(false);
            return false;
        },
        [id, role, dispatch]
    );

    const refreshStatus = useCallback(
        async (row: SubscriptionRow): Promise<boolean> => {
            const data = await refreshSubscriptionRefundStatus({
                userId: id,
                userType: role,
                subscriptionId: row.subscriptionId,
                corporateTxnId: row.corporateTxnId,
            });
            if (data && data.status) {
                setRefresh(true);
                dispatch(
                    showToast({
                        description: `Refund status: ${data.data?.refundStatus ?? 'updated'}`,
                        variant: 'info',
                    })
                );
                return true;
            }
            if (data) {
                dispatch(
                    showToast({
                        description: data.message || 'Could not refresh status, try again',
                        variant: 'error',
                    })
                );
            }
            return false;
        },
        [id, role, dispatch]
    );

    useEffect(() => {
        getDataFromApi();
    }, [getDataFromApi, refresh]);

    return {
        isLoading,
        tableData,
        count,
        refundSubscription,
        refreshStatus,
        loader,
        sendOtp,
        otpLoader,
        fetchUsage,
        usage,
        usageLoading,
    };
};

export default useSubscriptionRefund;
