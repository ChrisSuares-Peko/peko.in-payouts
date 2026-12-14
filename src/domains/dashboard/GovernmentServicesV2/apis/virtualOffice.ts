import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { VirtualOfficeFormValues } from '../types/virtualOffice';

// Backed by purchase's govtServicesVirtualOfficeV2 routes. Direct SmartForm submit — no OTP step;
// partner KYC uses the shared apis/peopleKyc.
const base = (userType: string, userId: string | number) =>
    `${userType}/${userId}/purchase/govt-services/v2/virtual-office`;

export const submitVirtualOfficeFilingApi = async (
    userId: string | number,
    userType: string,
    applicationRowId: number,
    formData: VirtualOfficeFormValues
): Promise<{ applicationId?: number; message: string } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId?: number }> = await ApiClient.post(
            `${base(userType, userId)}/filing`,
            { applicationRowId, formData }
        );
        return resp.data ? { ...resp.data, message: resp.message } : null;
    } catch {
        return null;
    }
};
