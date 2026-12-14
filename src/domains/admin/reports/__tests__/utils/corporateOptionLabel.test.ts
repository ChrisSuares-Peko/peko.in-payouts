import { describe, expect, it } from 'vitest';

import { corporateOptionLabel } from '../../utils/corporateOptionLabel';

describe('corporateOptionLabel', () => {
    it('shows the corporate name with its id', () => {
        expect(corporateOptionLabel({ name: 'Naav Innovations', username: '100000001' })).toBe(
            'Naav Innovations - 100000001'
        );
    });

    it('shows only the id when the corporate has no name, without a dangling separator', () => {
        expect(corporateOptionLabel({ name: '', username: '100001025' })).toBe('100001025');
    });
});
