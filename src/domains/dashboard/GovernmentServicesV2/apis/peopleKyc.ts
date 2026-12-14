import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Shared person-KYC calls (vendor kyc-status checklist + People Document upload) for any govt
// service filing. Backed by purchase's govtServicesPeopleKycV2 routes.
export interface PersonKycDocument {
    documentType: string;
    mandatory: number;
    documentNid: number | string;
    fileName: string | null;
    docLink: string | null;
}

const base = (userType: string, userId: string | number) => `${userType}/${userId}/purchase/govt-services/v2/people`;

export const getPeopleKycApi = async (
    userId: string | number,
    userType: string,
    applicationRowId: number,
    peopleId: string
): Promise<PersonKycDocument[] | null> => {
    try {
        const resp: SuccessGenericResponse<{ documents: PersonKycDocument[] }> = await ApiClient.get(`${base(userType, userId)}/kyc`, {
            params: { applicationRowId, peopleId },
        });
        return resp.data?.documents ?? [];
    } catch {
        return null;
    }
};

export const uploadPeopleKycDocumentApi = async (
    userId: string | number,
    userType: string,
    body: { applicationRowId: number; peopleId: string; documentNid: number | string; fileBase64: string; fileName: string }
): Promise<boolean> => {
    try {
        await ApiClient.post(`${base(userType, userId)}/document`, body);
        return true;
    } catch {
        return false;
    }
};
