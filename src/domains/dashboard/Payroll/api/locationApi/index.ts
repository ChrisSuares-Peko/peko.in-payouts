import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

type LocationList = { locations: string[] };

// The Location dropdown's list: "Remote" first, then the company's locations A to Z. New
// locations are added by saving an employee with one, so there is no add call.
export const listLocationsAPI = async (payload: { userId: number; userType: string }) => {
    try {
        const resp: SuccessGenericResponse<LocationList> = await ApiClient.get(
            `/${payload.userType}/${payload.userId}/payroll/location`
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};
