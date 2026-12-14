import { describe, expect, it } from 'vitest';
import { AnyObject, ObjectSchema } from 'yup';

import { addBankAccountSchema } from '../../schema/addBankAccountSchema';
import { editUserSchema } from '../../schema/editUserSchema';
import { expensePolicySchema } from '../../schema/expensePolicySchema';
import { inviteUserSchema } from '../../schema/inviteUserSchema';
import { peopleKycSchema } from '../../schema/peopleKycSchema';

const errorAt = (schema: ObjectSchema<AnyObject>, path: string, values: AnyObject) =>
    schema
        .validateAt(path, values)
        .then(() => null)
        .catch((error: Error) => error.message);

describe('addBankAccountSchema', () => {
    const valid = {
        accountName: 'VANTA LOGISTICS PRIVATE LIMITED',
        accountNumber: '50200012344410',
        confirmAccountNumber: '50200012344410',
        ifsc: 'HDFC0000240',
    };

    it('accepts a whitelisted account', async () => {
        await expect(addBankAccountSchema.isValid(valid)).resolves.toBe(true);
    });

    it('checks the account number twice and the IFSC format', async () => {
        expect(
            await errorAt(addBankAccountSchema, 'confirmAccountNumber', {
                ...valid,
                confirmAccountNumber: '50200012344411',
            })
        ).toBe('Account numbers do not match');
        expect(
            await errorAt(addBankAccountSchema, 'accountNumber', {
                ...valid,
                accountNumber: '12345678',
            })
        ).toBe('Please enter a valid account number of 9 to 18 digits');
        expect(await errorAt(addBankAccountSchema, 'ifsc', { ...valid, ifsc: 'HDFC1000240' })).toBe(
            'Please enter a valid IFSC (e.g. HDFC0000240)'
        );
    });
});

describe('inviteUserSchema', () => {
    const valid = {
        name: 'Meera Iyer',
        email: 'meera.iyer@vantalogistics.in',
        mobile: '9820012345',
        policyId: 'EXP-POL-00001',
        expiresInDays: 7,
    };

    it('accepts a complete invite', async () => {
        await expect(inviteUserSchema.isValid(valid)).resolves.toBe(true);
    });

    it('reports each field in the standard wording', async () => {
        expect(await errorAt(inviteUserSchema, 'name', { ...valid, name: ' Meera' })).toBe(
            'Full name cannot start with whitespace'
        );
        expect(await errorAt(inviteUserSchema, 'name', { ...valid, name: 'Meera  Iyer' })).toBe(
            'Full name cannot contain consecutive whitespaces'
        );
        expect(await errorAt(inviteUserSchema, 'email', { ...valid, email: 'meera@' })).toBe(
            'Please enter a valid work email'
        );
        expect(await errorAt(inviteUserSchema, 'mobile', { ...valid, mobile: '1234567890' })).toBe(
            'Please enter a valid 10-digit mobile number'
        );
        expect(await errorAt(inviteUserSchema, 'policyId', { ...valid, policyId: undefined })).toBe(
            'Please select an expense policy'
        );
    });

    it('needs a policy when editing a user too', async () => {
        await expect(
            editUserSchema.isValid({
                name: 'Meera Iyer',
                mobile: '9820012345',
                policyId: undefined,
            })
        ).resolves.toBe(false);
    });
});

describe('expensePolicySchema', () => {
    const valid = {
        name: 'Field staff',
        description: '',
        perTransactionLimit: '2500',
        monthlyLimit: '20000',
        noteAbove: '',
        receiptAbove: '',
        autoApproveBelow: '',
    };

    it('accepts limits with the optional checks left blank', async () => {
        await expect(expensePolicySchema.isValid(valid)).resolves.toBe(true);
    });

    it('keeps the limits positive, in order and within range', async () => {
        expect(
            await errorAt(expensePolicySchema, 'perTransactionLimit', {
                ...valid,
                perTransactionLimit: '0',
            })
        ).toBe('Per transaction limit must be greater than 0');
        expect(
            await errorAt(expensePolicySchema, 'perTransactionLimit', {
                ...valid,
                perTransactionLimit: '30000',
            })
        ).toBe('Per transaction limit cannot exceed the monthly limit');
        expect(
            await errorAt(expensePolicySchema, 'monthlyLimit', {
                ...valid,
                monthlyLimit: '10000000',
            })
        ).toBe('Monthly limit cannot exceed ₹99,99,999');
        expect(
            await errorAt(expensePolicySchema, 'name', { ...valid, name: 'Fuel <script>' })
        ).toBe("Policy name can only contain letters, numbers, spaces and & ( ) _ . , ' / -");
    });
});

describe('peopleKycSchema', () => {
    const owner = (overrides: AnyObject = {}) => ({
        key: 'person-1',
        name: 'Rahul Sharma',
        pan: new File(['pan'], 'pan.pdf', { type: 'application/pdf' }),
        idDocument: new File(['id'], 'passport.jpg', { type: 'image/jpeg' }),
        ...overrides,
    });

    it('accepts up to 10 people, each with a name, a PAN card and an ID document', async () => {
        await expect(peopleKycSchema.isValid({ people: [owner()] })).resolves.toBe(true);
        await expect(
            peopleKycSchema.isValid({ people: Array.from({ length: 10 }, () => owner()) })
        ).resolves.toBe(true);
        expect(
            await errorAt(peopleKycSchema, 'people', {
                people: Array.from({ length: 11 }, () => owner()),
            })
        ).toBe('You can add up to 10 people');
        expect(await errorAt(peopleKycSchema, 'people', { people: [] })).toBe(
            'Please add at least one person'
        );
    });

    it('asks for each missing detail', async () => {
        const values = { people: [owner({ name: '', pan: null, idDocument: null })] };
        expect(await errorAt(peopleKycSchema, 'people[0].name', values)).toBe(
            'Please enter the full name'
        );
        expect(await errorAt(peopleKycSchema, 'people[0].pan', values)).toBe(
            'Please upload the PAN card'
        );
        expect(await errorAt(peopleKycSchema, 'people[0].idDocument', values)).toBe(
            'Please upload the ID document'
        );
        expect(
            await errorAt(peopleKycSchema, 'people[0].name', {
                people: [owner({ name: 'Rahul  Sharma' })],
            })
        ).toBe('Full name cannot contain consecutive whitespaces');
        expect(
            await errorAt(peopleKycSchema, 'people[0].name', {
                people: [owner({ name: 'Rahul Sharma 2' })],
            })
        ).toBe('Full name can only contain letters, spaces, dots, apostrophes and hyphens');
    });
});
