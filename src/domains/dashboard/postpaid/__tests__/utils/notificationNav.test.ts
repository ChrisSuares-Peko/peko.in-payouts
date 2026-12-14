import { describe, expect, it } from 'vitest';

import { postpaidPathOf } from '../../utils/notificationNav';

describe('postpaidPathOf', () => {
    it('opens the bills for bill and payment notices and the dashboard for limit notices', () => {
        expect(postpaidPathOf('POSTPAID_BILL_ISSUED')).toBe('/postpaid/bills');
        expect(postpaidPathOf('POSTPAID_PAYMENT_RECEIVED')).toBe('/postpaid/bills');
        expect(postpaidPathOf('POSTPAID_FROZEN')).toBe('/postpaid/bills');
        expect(postpaidPathOf('POSTPAID_LIMIT_USAGE')).toBe('/postpaid/dashboard');
        expect(postpaidPathOf('POSTPAID_LIMIT_REACHED')).toBe('/postpaid/dashboard');
    });

    it('leaves other services’ notices alone', () => {
        expect(postpaidPathOf('UNFREEZE_REQUEST')).toBeNull();
        expect(postpaidPathOf(undefined)).toBeNull();
    });
});
