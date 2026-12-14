import { useCallback, useEffect, useRef } from 'react';

import { useLocation } from 'react-router-dom';

import { enterFocusMode, exitFocusMode } from '@src/slices/focusModeSlice';

import { useAppDispatch, useAppSelector } from './store';

export const useFocusMode = (label: string) => {
    const dispatch = useAppDispatch();
    const active = useAppSelector(state => state.reducer.focusMode.label === label);
    const { key: locationKey } = useLocation();
    const enteredAt = useRef<string | null>(null);

    const exit = useCallback(() => {
        enteredAt.current = null;
        dispatch(exitFocusMode());
    }, [dispatch]);

    const enter = useCallback(() => {
        enteredAt.current = locationKey;
        dispatch(enterFocusMode(label));
    }, [dispatch, label, locationKey]);

    const toggle = useCallback(() => (active ? exit() : enter()), [active, enter, exit]);

    useEffect(() => {
        if (active && enteredAt.current !== null && enteredAt.current !== locationKey) exit();
    }, [active, locationKey, exit]);

    useEffect(
        () => () => {
            dispatch(exitFocusMode());
        },
        [dispatch]
    );

    return { active, enter, exit, toggle };
};
