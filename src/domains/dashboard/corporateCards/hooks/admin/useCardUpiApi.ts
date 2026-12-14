import { useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { updateCardUpi } from '../../api/admin/cardLimitsApi';

export const useCardUpiApi = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);

    const submitUpi = async (cardIssuanceId: string, enabled: boolean) => {
        setIsLoading(true);
        const res = await updateCardUpi(role, id, cardIssuanceId, { enabled });
        setIsLoading(false);
        return res;
    };

    return { submitUpi, isLoading };
};
