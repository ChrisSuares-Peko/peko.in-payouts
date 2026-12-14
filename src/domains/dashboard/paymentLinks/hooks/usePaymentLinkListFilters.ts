import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPaymentLinkListFilters } from '../api';
import { PaymentLinkFilterOption } from '../types/paymentLinkTypes';

const toOptions = (options: unknown): PaymentLinkFilterOption[] =>
    Array.isArray(options)
        ? options.map(option => ({ value: option.value, label: option.label }))
        : [];

const usePaymentLinkListFilters = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(true);
    const [statusOptions, setStatusOptions] = useState<PaymentLinkFilterOption[]>([]);
    const [typeOptions, setTypeOptions] = useState<PaymentLinkFilterOption[]>([]);

    const getFilters = useCallback(async () => {
        setIsLoading(true);
        const data = await getPaymentLinkListFilters({ userId: id, userType: role });
        if (data) {
            setStatusOptions(toOptions(data.statuses));
            setTypeOptions(toOptions(data.types));
        }
        setIsLoading(false);
    }, [id, role]);

    useEffect(() => {
        getFilters();
    }, [getFilters]);

    return { statusOptions, typeOptions, filtersLoading: isLoading };
};

export default usePaymentLinkListFilters;
