import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { VendorDirector } from '.';
import { UdyamBankSnapshot } from '../types';
import { NicTree } from '../utils/nicCatalogue';

// UDYAM Registration's own API functions, kept out of apis/index.ts for the same reason
// apis/objection.ts is — one file per flow.

const readKey = (row: Record<string, unknown>, keys: string[]): string => {
    const hit = keys.find((key) => typeof row[key] === 'string' && (row[key] as string).trim());
    return hit ? String(row[hit]).trim() : '';
};

// Bank lines the preview shows (doc §6.4). View Business carries only a `bank_account` COUNT
// today — verified live, it comes back 0 with no bank_name / ifsc / account_number anywhere in
// business_info — so when the count is 0 the form asks for them instead. The named fields below
// are read defensively so a business that does have one starts filling the preview on its own.
export interface UdyamBusinessBank {
    hasVendorBank: boolean;
    accountName: string;
    accountType: string;
    bankName: string;
    bankAccountNumber: string;
    ifscCode: string;
}

const readBank = (row: Record<string, unknown>): UdyamBusinessBank => ({
    hasVendorBank: Number(row.bank_account ?? 0) > 0,
    accountName: readKey(row, ['account_name', 'accountName']),
    accountType: readKey(row, ['account_type', 'accountType']),
    bankName: readKey(row, ['bank_name', 'bankName']),
    bankAccountNumber: readKey(row, ['bank_account_number', 'account_number', 'bankAccountNumber']),
    ifscCode: readKey(row, ['ifsc', 'ifsc_code', 'ifscCode']),
});

// One View Business call for everything Form 1 loads (doc §4.1-4.2): the people on the business,
// in the shared VendorDirector shape, plus its Aadhaar and bank record. The vendor renamed
// promoter_info to people_info by 2026-10-30; the old key stays as a fallback.
export const getUdyamBusinessApi = async (
    userId: string | number,
    userType: string,
    vendorApplicationId: string | number
): Promise<{ people: VendorDirector[]; businessAadhaar: string; bank: UdyamBusinessBank }> => {
    const emptyBank: UdyamBusinessBank = {
        hasVendorBank: false,
        accountName: '',
        accountType: '',
        bankName: '',
        bankAccountNumber: '',
        ifscCode: '',
    };
    try {
        const resp: SuccessGenericResponse<{
            people_info?: VendorDirector[];
            promoter_info?: VendorDirector[];
            business_info?: Record<string, unknown>;
        }> = await ApiClient.get(`${userType}/${userId}/purchase/govt-services/v2/vendor-business-detail`, {
            params: { application_id: vendorApplicationId },
        });
        const businessInfo = resp.data?.business_info ?? {};
        return {
            people: resp.data?.people_info ?? resp.data?.promoter_info ?? [],
            businessAadhaar: String(businessInfo.aadhaar ?? '').trim(),
            bank: readBank(businessInfo),
        };
    } catch {
        return { people: [], businessAadhaar: '', bank: emptyBank };
    }
};

// IndiaFilings' Udyam state/district list (MCA codes). The address dropdowns use its names so the
// filing can look the codes up exactly.
export interface UdyamStateCode {
    state_code: string;
    state_name: string;
    districts: { district_code: string; district_name: string }[];
}

export const getUdyamStatesApi = async (userId: string | number, userType: string): Promise<UdyamStateCode[]> => {
    try {
        const resp: SuccessGenericResponse<{ states: UdyamStateCode[] }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/udyam-states`
        );
        return resp.data?.states ?? [];
    } catch {
        return [];
    }
};

// The vendor's NIC tree for the Form 3 cascade; null when it can't be loaded (the interceptor toasts why).
export const getUdyamNicTreeApi = async (userId: string | number, userType: string): Promise<NicTree | null> => {
    try {
        const resp: SuccessGenericResponse<{ tree: NicTree }> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/udyam-nic`
        );
        return resp.data?.tree ?? null;
    } catch {
        return null;
    }
};

// Writes the bank record onto the vendor business (Bank Account Update API) so View Business carries
// it. Called only while the business has none.
export const updateUdyamBankAccountApi = async (
    userId: string | number,
    userType: string,
    body: { vendorCatalogId: string; applicationRowId: number | null; bank: UdyamBankSnapshot }
): Promise<boolean> => {
    try {
        await ApiClient.put(`${userType}/${userId}/purchase/govt-services/v2/vendor-bank-account`, body);
        return true;
    } catch {
        return false;
    }
};
