import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    freezeAccount as freezeAccountApi,
    requestLimitChange as requestLimitChangeApi,
    unfreezeAccount as unfreezeAccountApi,
    waiveFee as waiveFeeApi,
} from '../../api/postpaid/accounts';
import { LimitChangePayload } from '../../types/postpaid/accounts';

type Props = {
    onChanged?: () => void;
};

const useAccountActions = ({ onChanged }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isBusy, setIsBusy] = useState(false);

    const run = useCallback(
        async (call: () => Promise<unknown>, success: string) => {
            setIsBusy(true);
            const res = await call();
            setIsBusy(false);
            if (!res) return false;
            dispatch(showToast({ variant: 'success', description: success }));
            onChanged?.();
            return true;
        },
        [dispatch, onChanged]
    );

    const freeze = useCallback(
        (accountId: string, remarks: string) =>
            run(() => freezeAccountApi(role, id, accountId, remarks), 'Account paused.'),
        [run, role, id]
    );

    const unfreeze = useCallback(
        (accountId: string, remarks: string) =>
            run(() => unfreezeAccountApi(role, id, accountId, remarks), 'Account unpaused.'),
        [run, role, id]
    );

    const requestLimitChange = useCallback(
        (accountId: string, payload: LimitChangePayload) =>
            run(
                () => requestLimitChangeApi(role, id, accountId, payload),
                'Limit change sent for approval.'
            ),
        [run, role, id]
    );

    const waiveFee = useCallback(
        (accountId: string, transactionId: string, remarks: string) =>
            run(() => waiveFeeApi(role, id, accountId, transactionId, remarks), 'Late fee waived.'),
        [run, role, id]
    );

    return { freeze, unfreeze, requestLimitChange, waiveFee, isBusy };
};

export default useAccountActions;
