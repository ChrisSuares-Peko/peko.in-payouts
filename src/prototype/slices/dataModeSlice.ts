// PROTOTYPE-SETUP: demo data switch. 'dummy' = screens show sample data, 'empty' = empty states.
// Persisted (store.ts whitelist) so a reload keeps the presenter's choice. Infrastructure only: Payouts
// hooks read it once their dummy data is wired in (see docs/progress.md, Phase 7).
import { PayloadAction, createSlice } from '@reduxjs/toolkit';

export type DataMode = 'dummy' | 'empty';

interface DataModeState {
    mode: DataMode;
}

const initialState: DataModeState = { mode: 'dummy' };

const dataModeSlice = createSlice({
    name: 'dataMode',
    initialState,
    reducers: {
        setDataMode: (state, action: PayloadAction<DataMode>) => {
            state.mode = action.payload;
        },
    },
});

export const { setDataMode } = dataModeSlice.actions;
export default dataModeSlice.reducer;
