import { describe, expect, it } from 'vitest';

import { kindMeta } from '../../../accountingExport/utils/entries';

describe('card kinds', () => {
    it('describes card spends and refunds', () => {
        expect(kindMeta('CARD_SPEND')).toMatchObject({ label: 'Card spend', tone: 'info' });
        expect(kindMeta('CARD_REFUND')).toMatchObject({ label: 'Card refund', tone: 'warning' });
        expect(kindMeta('CARD_SPEND').description).toMatch(/card account/i);
        expect(kindMeta('CARD_REFUND').description).toMatch(/refund/i);
    });
});
