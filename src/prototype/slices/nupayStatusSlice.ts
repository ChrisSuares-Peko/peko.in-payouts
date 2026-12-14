// PROTOTYPE-SETUP: NuPay onboarding status for the demo, chosen in the Prototype nav and persisted.
// useNupayMerchants returns it instead of calling payment/nupay/onboarding-status, so PayoutActivation
// routes naturally: SUCCESS -> dashboard, PENDING -> under review, FAILED -> rejected,
// NOT_STARTED -> activation form.
import { PayloadAction, createSlice } from '@reduxjs/toolkit';

export type PrototypeNupayStatus = 'SUCCESS' | 'PENDING' | 'FAILED' | 'NOT_STARTED';

export const PROTOTYPE_NUPAY_STATUSES: PrototypeNupayStatus[] = [
    'SUCCESS',
    'PENDING',
    'FAILED',
    'NOT_STARTED',
];

interface NupayStatusState {
    status: PrototypeNupayStatus;
}

const initialState: NupayStatusState = { status: 'SUCCESS' };

const nupayStatusSlice = createSlice({
    name: 'prototypeNupayStatus',
    initialState,
    reducers: {
        setPrototypeNupayStatus: (state, action: PayloadAction<PrototypeNupayStatus>) => {
            state.status = action.payload;
        },
    },
});

export const { setPrototypeNupayStatus } = nupayStatusSlice.actions;
export default nupayStatusSlice.reducer;
