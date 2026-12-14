import { useCallback, useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { addInternalAccounts, getAllAccounts } from '../../api/internalAccounts';
import {
    AccountType,
    AddInternalAccountsPayload,
    ApiResponseAllAccounts,
} from '../../types/internalAccountsTypes';

const useAddInternalAccounts = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [allAccounts, setAllAccounts] = useState<AccountType[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const searchRequest = useRef(0);
    const dispatch = useAppDispatch();

    const getAllAccountsData = useCallback(
        async (searchText: string) => {
            const requestId = searchRequest.current + 1;
            searchRequest.current = requestId;
            const query = searchText.trim();
            if (query.length < 2) {
                setAllAccounts([]);
                setIsLoading(false);
                return;
            }

            setAllAccounts([]);
            setIsLoading(true);
            const data: ApiResponseAllAccounts | false = await getAllAccounts(
                { userId: id, userType: role },
                query
            );
            if (requestId !== searchRequest.current) return;
            if (data) {
                setAllAccounts(data.allAccounts || []);
            } else {
                dispatch(
                    showToast({
                        description: `Not able to search connected accounts`,
                        variant: 'error',
                    })
                );
            }
            setIsLoading(false);
        },
        [id, role, dispatch]
    );

    const createInternalAccounts = useCallback(
        async (payload: AddInternalAccountsPayload) => {
            setIsLoading(true);
            const data = await addInternalAccounts({
                userId: id,
                userType: role,
                ...payload,
            });
            if (data) {
                return true;
            }
            setIsLoading(false);
            return false;
        },
        [id, role]
    );

    return {
        isLoading,
        allAccounts,
        getAllAccountsData,
        createInternalAccounts,
    };
};

export default useAddInternalAccounts;
