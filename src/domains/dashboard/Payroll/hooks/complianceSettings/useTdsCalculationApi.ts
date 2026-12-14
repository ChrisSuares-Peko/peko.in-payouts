import { useCallback, useEffect, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getTdsCalculationApi, updateTdsCalculationApi } from '../../api/complianceSettings/index';
import { TdsCalculation, TdsCalculationPayload } from '../../types/complianceSettings/complianceSettingsType';

// Compliance Settings > TDS > TDS calculation — the saved setting and the "adjust in"
// months the dropdown may offer.
export default function useTdsCalculationApi() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const [calculation, setCalculation] = useState<TdsCalculation>();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const fetchCalculation = useCallback(async () => {
        setLoading(true);
        const response = await getTdsCalculationApi({ userId: id, userType: role });
        if (response.success && response.data) setCalculation(response.data);
        setLoading(false);
    }, [id, role]);

    useEffect(() => {
        if (id && role) fetchCalculation();
    }, [id, role, fetchCalculation]);

    const saveCalculation = async (payload: TdsCalculationPayload) => {
        setSaving(true);
        const response = await updateTdsCalculationApi({ ...payload, userId: id, userType: role });
        setSaving(false);

        if (response.success && response.data) {
            setCalculation(response.data);
            dispatch(showToast({ description: response.message || 'TDS calculation saved', variant: 'success' }));
            return true;
        }
        dispatch(
            showToast({ description: response.errorMessage || 'Failed to save the TDS calculation', variant: 'error' })
        );
        return false;
    };

    return { calculation, loading, saving, saveCalculation };
}
