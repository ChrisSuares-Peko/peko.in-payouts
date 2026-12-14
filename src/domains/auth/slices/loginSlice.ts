import { PayloadAction, createSlice } from '@reduxjs/toolkit';

import { UserRole } from '@customtypes/general';

export interface LoginState {
    token: string;
    refreshToken: string;
    sessionId: string;
    isAuthenticated?: boolean;
    role: string;
    id: number;
    username: string;
    roleName: string;
    redirectUrl: string;
    packageName: string;
    acs_user_id: string;
    corporateId?: any;
    subCorporateId?: number | null;
    subCorporateRole?: string | null;
    activeSubRole?: string | null;
    subCorporateUsername?: string;
    showPrivacyPolicyModal: boolean;
    // Populated only for a switched-to (or logged-in) employee identity.
    employeeId?: string;
    userAccessService?: any;
    email?: string;
    redirectURI?: string;
    name?: string;
    contactPersonName?: string;
    mobileNo?: string;
    service?: string;
    oauth_refreshToken?: string;
    sessionUUID?: string;
    autoLogin?: boolean;
    // The employee identity: one row, one id, whichever service invited them. Each service reads its own
    // entry out of `serviceMemberships` by its own label, so adding a service adds no field here.
    employeeProfileId?: number | string | null;
    employeeName?: string | null;
    employeeEmail?: string | null;
    employeeMobile?: string | null;
    serviceMemberships?: ServiceMembership[] | null;
}

export interface ServiceMembership {
    label: string;
    hasAccess: boolean;
    role?: string | null;
    status?: string | null;
    ref?: string | null;
    email?: string;
    redirectURI?: string;
    name?: string;
    contactPersonName?: string;
    mobileNo?: string;
    service?: string;
    oauth_refreshToken?: string;
    sessionUUID?: string;
    autoLogin?: boolean;
}

// PROTOTYPE-SETUP: login removed for the Payouts demo; the app boots as this signed-in corporate user.
// Single source of truth for the demo identity: userSlice derives its user from it and store.ts
// forces it back on every rehydration. No real token: the API client skips network auth without one.
export const MOCK_AUTHENTICATED_USER: LoginState = {
    token: '',
    refreshToken: '',
    sessionId: '',
    isAuthenticated: true,
    role: UserRole.CORPORATE,
    id: 1001,
    username: 'demo@acme-industries.in',
    roleName: 'corporate',
    redirectUrl: '',
    packageName: 'Business',
    acs_user_id: '',
    corporateId: 1001,
    subCorporateId: 0,
    subCorporateRole: null,
    activeSubRole: null,
    email: 'demo@acme-industries.in',
    name: 'Acme Industries Pvt Ltd',
    contactPersonName: 'Priya Sharma',
    mobileNo: '9876543210',
    employeeProfileId: null,
    employeeName: null,
    employeeEmail: null,
    employeeMobile: null,
    serviceMemberships: null,
    showPrivacyPolicyModal: false,
};

const initialState: LoginState = MOCK_AUTHENTICATED_USER;

export const loginSlice = createSlice({
    name: 'login',
    initialState,
    reducers: {
        loginSuccess: (state, action: PayloadAction<Partial<LoginState>>) => {
            state = { ...state, ...action.payload };
            return state;
        },
        setRedirectUrl: (state, action: PayloadAction<string>) => {
            state.redirectUrl = action.payload;
            return state;
        },
        setPrivacyModalVisible: (state, action: PayloadAction<boolean>) => {
            state.showPrivacyPolicyModal = action.payload;
        },
        setLogout: state => {
            state = initialState;
            return state;
        },
    },
});

export const { loginSuccess, setLogout, setRedirectUrl, setPrivacyModalVisible } =
    loginSlice.actions;

export default loginSlice.reducer;
