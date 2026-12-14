import { ReactNode } from 'react';

import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { act, renderHook } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import focusModeReducer from '@src/slices/focusModeSlice';

import { useFocusMode } from '../useFocusMode';

const makeStore = () =>
    configureStore({ reducer: { reducer: combineReducers({ focusMode: focusModeReducer }) } });

const wrapperFor =
    (store: ReturnType<typeof makeStore>) =>
    ({ children }: { children: ReactNode }) => (
        <Provider store={store}>
            <MemoryRouter initialEntries={['/reports']}>{children}</MemoryRouter>
        </Provider>
    );

const renderFocus = () => {
    const store = makeStore();
    const rendered = renderHook(
        () => ({ focus: useFocusMode('Accounting Export'), navigate: useNavigate() }),
        {
            wrapper: wrapperFor(store),
        }
    );
    return { store, ...rendered };
};

describe('useFocusMode', () => {
    it('toggles the label in and out of the store', () => {
        const { result, store } = renderFocus();

        expect(result.current.focus.active).toBe(false);

        act(() => result.current.focus.toggle());
        expect(result.current.focus.active).toBe(true);
        expect(store.getState().reducer.focusMode.label).toBe('Accounting Export');

        act(() => result.current.focus.toggle());
        expect(result.current.focus.active).toBe(false);
        expect(store.getState().reducer.focusMode.label).toBeNull();
    });

    it('leaves focus mode when the user navigates, such as through the breadcrumb', () => {
        const { result } = renderFocus();

        act(() => result.current.focus.enter());
        expect(result.current.focus.active).toBe(true);

        act(() => result.current.navigate('/reports'));
        expect(result.current.focus.active).toBe(false);
    });

    it('leaves focus mode when the owning view unmounts', () => {
        const { result, store, unmount } = renderFocus();

        act(() => result.current.focus.enter());
        unmount();

        expect(store.getState().reducer.focusMode.label).toBeNull();
    });
});
