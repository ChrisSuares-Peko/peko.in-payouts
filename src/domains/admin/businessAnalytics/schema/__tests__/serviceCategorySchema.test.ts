import { describe, expect, it } from 'vitest';

import { serviceCategorySchema } from '../serviceCategorySchema';

const valid = { category: 'Internal tool', displayName: 'Mswipe PG', showOnDashboard: false };

const errorFor = async (values: object) => {
    try {
        await serviceCategorySchema.validate(values);
        return undefined;
    } catch (error) {
        return (error as Error).message;
    }
};

describe('serviceCategorySchema', () => {
    it('accepts a category, a dashboard name and the show switch', async () => {
        expect(await errorFor(valid)).toBeUndefined();
    });

    it('reports missing, overlong and badly spaced values with the standard wording', async () => {
        expect(await errorFor({ ...valid, category: '' })).toBe('Please select a category');
        expect(await errorFor({ ...valid, category: 'x'.repeat(61) })).toBe(
            'Category cannot exceed 60 characters'
        );
        expect(await errorFor({ ...valid, category: ' Travel' })).toBe(
            'Category cannot start with whitespace'
        );
        expect(await errorFor({ ...valid, category: 'Bills  & utilities' })).toBe(
            'Category cannot contain consecutive whitespaces'
        );
        expect(await errorFor({ ...valid, displayName: '' })).toBe(
            'Please enter the dashboard name'
        );
        expect(await errorFor({ ...valid, displayName: 'x'.repeat(101) })).toBe(
            'Dashboard name cannot exceed 100 characters'
        );
    });
});
