import { useCallback } from 'react';

import { useAppSelector } from '@src/hooks/store';

import {
    checkEmployeeBankDetails,
    checkSavedBankDetails,
    saveBankDetailsWithBankName,
} from '../../api/employeeProfileApi';
import { BankCheckFormPayload, BankCheckResult } from '../../types/employeeprofile/types';

// Real-time bank check on the employee profile. Each call resolves to the result shown in
// the pop-up, or false when the server refused the request (its message is shown as a toast).
export function useBankCheckApi() {
    const { role, id } = useAppSelector(state => state.reducer.auth);

    const checkFromForm = useCallback(
        async (payload: BankCheckFormPayload): Promise<BankCheckResult | false> =>
            checkEmployeeBankDetails({ ...payload, userId: id, userType: role }),
        [id, role]
    );

    const checkSaved = useCallback(
        async (bankId: string): Promise<BankCheckResult | false> =>
            checkSavedBankDetails({ bankId, userId: id, userType: role }),
        [id, role]
    );

    const saveWithBankName = useCallback(
        async (attemptId: string): Promise<BankCheckResult | false> =>
            saveBankDetailsWithBankName({ attemptId, userId: id, userType: role }),
        [id, role]
    );

    return { checkFromForm, checkSaved, saveWithBankName };
}
