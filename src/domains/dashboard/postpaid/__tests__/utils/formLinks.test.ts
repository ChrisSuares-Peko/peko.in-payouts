import { describe, expect, it } from 'vitest';

import { withResolvedLinks } from '../../utils/formLinks';
import { form } from '../fixtures/application';

describe('withResolvedLinks', () => {
    it('fills config-backed links and leaves the other fields untouched', () => {
        const resolved = withResolvedLinks(form, {
            'config.postpaidTermsUrl': 'https://example.test/terms',
        });

        expect(resolved.fields.find(field => field.key === 'consentTerms')?.link).toEqual({
            text: 'Peko Postpaid terms',
            hrefFrom: 'config.postpaidTermsUrl',
            href: 'https://example.test/terms',
        });
        expect(resolved.fields.find(field => field.key === 'companyName')).toBe(form.fields[0]);
        expect(resolved.requiredDocuments).toBe(form.requiredDocuments);
    });

    it('keeps the link without an href when the config value is empty', () => {
        const resolved = withResolvedLinks(form, {});

        expect(
            resolved.fields.find(field => field.key === 'consentTerms')?.link?.href
        ).toBeUndefined();
    });
});
