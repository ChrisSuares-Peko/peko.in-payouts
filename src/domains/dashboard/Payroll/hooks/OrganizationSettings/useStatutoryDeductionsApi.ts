import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getStatutoryDeductionsApi, updateStatutoryDeductionStatusApi } from '../../api/complianceSettings/index';
import {
    StatutoryDeductionsStatus,
    StatutoryDeductionSwitchKey,
} from '../../types/complianceSettings/complianceSettingsType';
import { announceEpfStatusChanged, useOnEpfStatusChanged } from '../../utils/orgSettings/epfStatusSync';

// Statutory rows of HR Settings > Salary Components > Deductions (EPF, ESI, Professional
// Tax, LWF, Income Tax) with their company-wide status.
export default function useStatutoryDeductionsApi() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const [statutoryStatus, setStatutoryStatus] = useState<StatutoryDeductionsStatus>();
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const fetchStatus = useCallback(async () => {
        setLoading(true);
        const response = await getStatutoryDeductionsApi({ userId: id, userType: role });
        if (response.success && response.data) setStatutoryStatus(response.data);
        setLoading(false);
    }, [id, role]);

    useEffect(() => {
        if (id && role) fetchStatus();
    }, [id, role, fetchStatus]);

    // EPF switched in Compliance Settings > EPF — refresh the rows quietly, no table spinner.
    const refreshQuietly = useCallback(async () => {
        const response = await getStatutoryDeductionsApi({ userId: id, userType: role });
        if (response.success && response.data) setStatutoryStatus(response.data);
    }, [id, role]);
    useOnEpfStatusChanged('salary-components', refreshQuietly);

    // An earning saved/deleted in the same screen can change what counts as PF wages — the
    // EPF row's rule text ("12% of Basic + DA + HRA") follows without a page reload.
    const { refreshSalaryComp } = useAppSelector(state => state.reducer.orgSettings);
    const isFirstRefresh = useRef(true);
    useEffect(() => {
        if (isFirstRefresh.current) {
            isFirstRefresh.current = false;
            return;
        }
        if (id && role) refreshQuietly();
    }, [refreshSalaryComp]); // eslint-disable-line react-hooks/exhaustive-deps

    // Resolves true when the change was saved. A refusal (e.g. EPF at 20 or more active
    // employees) is already shown as a toast by the API client — the caller keeps its
    // drawer open.
    const updateStatus = async (key: StatutoryDeductionSwitchKey, isApplicable: boolean) => {
        setUpdating(true);
        const response = await updateStatutoryDeductionStatusApi({ key, isApplicable, userId: id, userType: role });
        setUpdating(false);

        if (response.success && response.data) {
            setStatutoryStatus(response.data);
            if (key === 'epf') announceEpfStatusChanged('salary-components');
            if (response.message) {
                dispatch(showToast({ description: response.message, variant: 'success' }));
            }
            return true;
        }
        return false;
    };

    return { statutoryStatus, loading, updating, updateStatus, refetch: fetchStatus };
}
