import { describe, expect, it } from 'vitest';

import reducer, { enterFocusMode, exitFocusMode } from '../focusModeSlice';

const initial = reducer(undefined, { type: '@@INIT' });

describe('focusModeSlice', () => {
    it('starts outside focus mode', () => {
        expect(initial.label).toBeNull();
    });

    it('remembers which view entered focus mode', () => {
        expect(reducer(initial, enterFocusMode('Accounting Export')).label).toBe(
            'Accounting Export'
        );
    });

    it('clears the label on exit', () => {
        const entered = reducer(initial, enterFocusMode('Accounting Export'));

        expect(reducer(entered, exitFocusMode()).label).toBeNull();
    });
});
