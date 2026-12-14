import { describe, expect, it } from 'vitest';

import { paymentNameError, selectableUploadMonths, uploadFileError } from '../../utils/bonusIncentive';

const fileOf = (name: string, size: number) => ({ name, size }) as File;

describe('Bonus & Incentives rules', () => {
    it('refuses the Name cases from the spec', () => {
        expect(paymentNameError('')).toBeNull();
        expect(paymentNameError('Travel Allowance')).toBeNull();
        expect(paymentNameError('A')).toBe('Name must be at least 2 characters');
        expect(paymentNameError('x'.repeat(51))).toBe('Name cannot be more than 50 characters');
        expect(paymentNameError('Travel@')).toBe('Name can only have letters, numbers, spaces and & / ( ) . -');
        expect(paymentNameError('pf')).toBe(
            'PF, ESI, TDS, Professional Tax and LWF are calculated by payroll and cannot be used as a name'
        );
    });

    it('checks the file before upload', () => {
        expect(uploadFileError(null)).toBe('Please upload the filled template (.xlsx)');
        expect(uploadFileError(fileOf('pay.txt', 10))).toBe(
            '"pay.txt" is not an Excel file. Upload the template as .xlsx.'
        );
        expect(uploadFileError(fileOf('big.xlsx', 12.4 * 1024 * 1024))).toBe(
            '"big.xlsx" is 12.4 MB. The limit is 10 MB.'
        );
        expect(uploadFileError(fileOf('blank.xlsx', 0))).toBe('"blank.xlsx" is empty.');
        expect(uploadFileError(fileOf('ok.xlsx', 2048))).toBeNull();
    });

    it('offers next month and the last 12 months', () => {
        const options = selectableUploadMonths(new Date(2026, 11, 9));
        expect(options).toHaveLength(14);
        expect(options[0].label).toBe('January 2027');
        expect(options[1].label).toBe('December 2026');
        expect(options[13].label).toBe('December 2025');
    });
});
