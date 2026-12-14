import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// Digital Signature's own API functions, kept out of apis/index.ts for the same reason
// apis/objection.ts is — one file per flow.

// Files the DSC Smart Form (Individual or Company, decided by the paid catalog on the BE) and marks
// the application COMPLETED. formData is the form's own values.
export const submitDscFilingApi = async (
    userId: string | number,
    userType: string,
    applicationRowId: number,
    formData: object
): Promise<{ applicationId: number } | null> => {
    try {
        const resp: SuccessGenericResponse<{ applicationId: number }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/dsc/filing`,
            { applicationRowId, formData }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};

// Country master list for the shipping Country dropdown and (later) the people profile's
// Residency / Citizenship pickers. This is the v1 govt-services master-data route, not a v2 one:
// it is plain reference data that already works, so DSC reuses it rather than adding an endpoint.
export const getDscCountriesApi = async (
    userId: string | number,
    userType: string
): Promise<{ label: string; value: string }[]> => {
    try {
        const resp: SuccessGenericResponse<{ name: string; code: string }[]> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/countries`
        );
        return (resp.data ?? []).map((country) => ({ label: country.name, value: country.name }));
    } catch {
        return [];
    }
};
