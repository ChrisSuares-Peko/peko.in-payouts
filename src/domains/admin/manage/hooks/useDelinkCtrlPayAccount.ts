import { useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { delinkCtrlPayAccount } from '../api/ctrlPayKyb';

const useDelinkCtrlPayAccount = () => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isDelinking, setIsDelinking] = useState(false);

    const delink = async (corporateId: number) => {
        setIsDelinking(true);
        const delinked = await delinkCtrlPayAccount(role, id, corporateId);
        setIsDelinking(false);
        if (delinked) {
            dispatch(showToast({ variant: 'success', description: 'CTRLPay account delinked' }));
        }
        return delinked;
    };

    return { delink, isDelinking };
};

export default useDelinkCtrlPayAccount;
