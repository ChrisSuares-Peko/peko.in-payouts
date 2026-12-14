import { PayloadAction, createSlice } from '@reduxjs/toolkit';

import VendorPayoutsIcon from '@assets/icons/VendorPayouts.svg';
import { ServicesListResponse } from '@customtypes/general';
import { staticPartnerPermissions } from '@domains/admin/settings/utils/staticPartnerPermissions';
import { accessKeys } from '@utils/accessKeys';
import { staticCorporateServiceAccess } from '@utils/staticCorporateServiceAccess';

interface ApiState {
    services: ServicesListResponse | null;
    servicesLoadFailed: boolean;
    isAdmin: boolean;
}

// PROTOTYPE-SETUP: no /user/services call in the demo. Seed the full corporate service list (same
// shape the live API returns and the guards read) with only Payouts (accessKey vendor_payouts)
// accessible; every other service stays in the list with hasAccess: false.
const PAYOUTS_LABEL = staticPartnerPermissions.find(
    permission => permission.accessKey === accessKeys.vendorPayouts
)?.label;

export const PROTOTYPE_SERVICE_ACCESS: ServicesListResponse['data'] = staticCorporateServiceAccess.map(
    service => {
        const hasAccess = service.label === PAYOUTS_LABEL;
        return {
            ...service,
            // PROTOTYPE-SETUP: local Payouts icon instead of the cdn.peko.one URL from the catalogue.
            ...(hasAccess ? { icon: VendorPayoutsIcon } : {}),
            hasAccess,
            subServices: service.subServices.map(subService => ({ ...subService, hasAccess })),
        };
    }
);

const initialState: ApiState = {
    services: { data: PROTOTYPE_SERVICE_ACCESS, isAdmin: false },
    servicesLoadFailed: false,
    isAdmin: false,
};

export const userSlice = createSlice({
    name: 'services',
    initialState,
    reducers: {
        setServices: (state, action: PayloadAction<Partial<ApiState>>) => {
            state = { ...state, ...action.payload };
            return state;
        },
    },
});

export const { setServices } = userSlice.actions;

export default userSlice.reducer;
