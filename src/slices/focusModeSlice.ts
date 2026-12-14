import { PayloadAction, createSlice } from '@reduxjs/toolkit';

export interface FocusModeState {
    label: string | null;
}

const initialState: FocusModeState = { label: null };

export const focusModeSlice = createSlice({
    name: 'focusMode',
    initialState,
    reducers: {
        enterFocusMode: (state, action: PayloadAction<string>) => {
            state.label = action.payload;
        },
        exitFocusMode: state => {
            state.label = null;
        },
    },
});

export const { enterFocusMode, exitFocusMode } = focusModeSlice.actions;

export default focusModeSlice.reducer;
