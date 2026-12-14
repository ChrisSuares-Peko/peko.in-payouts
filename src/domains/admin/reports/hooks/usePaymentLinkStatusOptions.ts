import { useCallback, useEffect, useState } from 'react';

import { DropDown } from '@customtypes/general';
import { useAppSelector } from '@src/hooks/store';

import { getPaymentLinkStatusOptionsApi } from '../api/paymentLinks';

const usePaymentLinkStatusOptions = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [statusOptions, setStatusOptions] = useState<DropDown>([]);

    const getStatusOptions = useCallback(async () => {
        setIsLoading(true);
        const data = await getPaymentLinkStatusOptionsApi({ userId: id, userType: role });
        if (Array.isArray(data)) {
            setStatusOptions(data.map(option => ({ value: option.value, label: option.label })));
        }
        setIsLoading(false);
    }, [id, role]);

    useEffect(() => {
        getStatusOptions();
    }, [getStatusOptions]);

    return { statusOptions, statusOptionsLoading: isLoading };
};

export default usePaymentLinkStatusOptions;
