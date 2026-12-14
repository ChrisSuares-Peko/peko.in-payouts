import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { StartupIndiaFormValues } from '../types/startupIndia';

// Backed by purchase's controllers/corporate/govtServicesStartupIndiaV2.js. Direct SmartForm
// submission, same as IEC — no OTP step.
export const submitStartupIndiaFilingApi = async (
    userId: string | number,
    userType: string,
    applicationRowId: number,
    formData: StartupIndiaFormValues
): Promise<{ applicationId?: number; message: string } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId?: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/startup-india/filing`,
            { applicationRowId, formData }
        );
        return resp.data ? { ...resp.data, message: resp.message } : null;
    } catch {
        return null;
    }
};

export interface PersonKycDocument {
    documentType: string;
    mandatory: number;
    documentNid: number | string;
    fileName: string | null;
    docLink: string | null;
}

// Vendor kyc-status checklist for one person, including anything already uploaded (doc §8).
export const getStartupIndiaPeopleKycApi = async (
    userId: string | number,
    userType: string,
    applicationRowId: number,
    peopleId: string
): Promise<PersonKycDocument[] | null> => {
    try {
        const resp: SuccessGenericResponse<{ documents: PersonKycDocument[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/startup-india/people-kyc`,
            { params: { applicationRowId, peopleId } }
        );
        return resp.data?.documents ?? [];
    } catch {
        return null;
    }
};

export const uploadStartupIndiaPeopleDocumentApi = async (
    userId: string | number,
    userType: string,
    body: { applicationRowId: number; peopleId: string; documentNid: number | string; fileBase64: string; fileName: string }
): Promise<boolean> => {
    try {
        await ApiClient.post(`${userType}/${userId}/purchase/govt-services/v2/startup-india/people-document`, body);
        return true;
    } catch {
        return false;
    }
};

export interface StartupIndiaNarratives {
    whoWeAre: string;
    problemStatement: string;
    solution: string;
    uniqueness: string;
    revenueGrowth: string;
}

// Our own Gemini call in officeAndBusiness (IndiaFilings' prompt) — their Generate isn't usable.
export const generateStartupIndiaProfileApi = async (
    userId: string | number,
    userType: string,
    body: { businessName: string; industry: string; sector: string; categories: string[]; website: string; about: string }
): Promise<StartupIndiaNarratives | null> => {
    try {
        const resp: SuccessGenericResponse<StartupIndiaNarratives> = await ApiClient.post(
            `${userType}/${userId}/officeAndBusiness/startup-india/generate`,
            body
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
