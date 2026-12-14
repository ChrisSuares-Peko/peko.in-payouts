import { describe, expect, it } from 'vitest';

import { getStepSchemas } from '../../schema';
import { EntityType } from '../../types';
import { personRequiredDocs, serviceDocFields } from '../../utils/proprietorDocuments';
import { PROMOTER_ROLE } from '../../utils/proprietorKyc';

// Step-level rules not covered by businessRegistration.test.ts: People KYC
// (Pvt/LLP), OPC KYC (nominee), Shareholding and Documents.

type ValidatableSchema = { validate: (v: unknown, o: object) => Promise<unknown> };
type Err = { path: string; message: string };

const errorsOf = async (schema: unknown, values: Record<string, unknown>): Promise<Err[]> => {
    try {
        await (schema as ValidatableSchema).validate(values, { abortEarly: false, context: values });
        return [];
    } catch (err) {
        const inner = (err as { inner?: Array<{ path?: string; message: string }> }).inner ?? [];
        return inner.map(e => ({ path: e.path ?? '', message: e.message }));
    }
};
const pathsOf = async (schema: unknown, values: Record<string, unknown>) =>
    (await errorsOf(schema, values)).map(e => e.path);
const messageAt = async (schema: unknown, values: Record<string, unknown>, path: string) =>
    (await errorsOf(schema, values)).find(e => e.path === path)?.message;

let seq = 0;
const person = (overrides: Record<string, unknown> = {}) => {
    seq += 1;
    const n = String(seq).padStart(4, '0');
    const pan = `ABCDE${n}F`;
    return {
        nationality: 'indian',
        pan,
        verifiedPan: pan,
        residency: 'INDIA',
        birthPlace: 'Delhi',
        birthDistrict: 'South Delhi',
        firstName: 'John',
        lastName: 'Doe',
        fathersName: 'Richard Doe',
        dob: '1990-01-01',
        salutation: 'mr',
        gender: 'male',
        qualification: 'Other',
        occupation: 'Business Owner',
        email: `person${n}@example.com`,
        mobile: `98765${n.padStart(5, '0')}`,
        address: {
            line1: '123 Road',
            pincode: '110003',
            city: 'Delhi',
            state: 'Delhi',
            durationYears: '5',
            durationMonths: '0',
        },
        ...overrides,
    };
};

const office = { registeredOffice: 'not_have' };
const primaryContact = { fullName: 'Asha Rao', email: 'asha@example.com', mobile: '9000000001' };

describe('Private Limited — Promoters (People KYC) step', () => {
    const kyc = getStepSchemas(EntityType.PRIVATE_LIMITED)[1];
    const promoters = (...roles: string[]) => roles.map(r => person({ promoterType: r }));

    it('accepts two "Director and Shareholder" promoters', async () => {
        expect(
            await pathsOf(kyc, {
                primaryContact,
                ...office,
                directors: promoters(PROMOTER_ROLE.DIRECTOR_SHAREHOLDER, PROMOTER_ROLE.DIRECTOR_SHAREHOLDER),
            })
        ).toEqual([]);
    });

    it('requires at least 2 promoters', async () => {
        expect(
            await messageAt(
                kyc,
                { ...office, directors: promoters(PROMOTER_ROLE.DIRECTOR_SHAREHOLDER) },
                'directors'
            )
        ).toBe('At least 2 promoters are required');
    });

    it('requires a promoter type on each promoter', async () => {
        expect(
            await messageAt(
                kyc,
                { ...office, directors: [person(), person({ promoterType: PROMOTER_ROLE.DIRECTOR_SHAREHOLDER })] },
                'directors.0.promoterType'
            )
        ).toBe('Please select the promoter type');
    });

    it('requires at least 2 director-type promoters', async () => {
        const errors = await errorsOf(kyc, {
            ...office,
            directors: promoters(PROMOTER_ROLE.SHAREHOLDER, PROMOTER_ROLE.SHAREHOLDER),
        });

        expect(errors.some(e => e.path === 'directors' && /At least 2 directors/.test(e.message))).toBe(true);
    });

    it('requires at least 2 shareholders (two "Director"-only promoters are not enough)', async () => {
        const errors = await errorsOf(kyc, {
            ...office,
            directors: promoters(PROMOTER_ROLE.DIRECTOR, PROMOTER_ROLE.DIRECTOR),
        });

        expect(errors.some(e => e.path === 'directors' && /At least 2 shareholders/.test(e.message))).toBe(
            true
        );
    });

    it('flags a PAN repeated across promoters and does not also demand it be verified', async () => {
        const first = person({ promoterType: PROMOTER_ROLE.DIRECTOR_SHAREHOLDER });
        const dup = person({
            promoterType: PROMOTER_ROLE.DIRECTOR_SHAREHOLDER,
            pan: first.pan.toLowerCase(),
            verifiedPan: '',
        });

        const errors = await errorsOf(kyc, { ...office, directors: [first, dup] });

        expect(errors).toContainEqual({
            path: 'directors.1.pan',
            message: 'This PAN is already used by another person',
        });
        expect(errors.map(e => e.message)).not.toContain('Please verify the PAN before continuing');
    });

    it('allows at most 3 directors without a DIN', async () => {
        const directors = promoters(
            PROMOTER_ROLE.DIRECTOR_SHAREHOLDER,
            PROMOTER_ROLE.DIRECTOR_SHAREHOLDER,
            PROMOTER_ROLE.DIRECTOR,
            PROMOTER_ROLE.DIRECTOR
        );

        expect(await messageAt(kyc, { ...office, directors }, 'directors.3.din')).toMatch(
            /at most 3 directors may be added without one/
        );

        directors[3] = { ...directors[3], din: '12345678' } as any;
        expect(await pathsOf(kyc, { ...office, directors })).not.toContain('directors.3.din');
    });

    it('does not count non-DIN-limited roles towards the no-DIN cap', async () => {
        const directors = promoters(
            PROMOTER_ROLE.DIRECTOR_SHAREHOLDER,
            PROMOTER_ROLE.DIRECTOR_SHAREHOLDER,
            PROMOTER_ROLE.DIRECTOR,
            PROMOTER_ROLE.DIRECTOR_REPRESENTATIVE,
            PROMOTER_ROLE.SHAREHOLDER
        );

        expect((await pathsOf(kyc, { ...office, directors })).filter(p => p.endsWith('.din'))).toEqual([]);
    });

    it('rejects a promoter email/mobile that duplicates the primary contact', async () => {
        const directors = promoters(PROMOTER_ROLE.DIRECTOR_SHAREHOLDER, PROMOTER_ROLE.DIRECTOR_SHAREHOLDER);
        directors[1] = { ...directors[1], email: 'ASHA@example.com', mobile: primaryContact.mobile };

        const paths = await pathsOf(kyc, { primaryContact, ...office, directors });

        expect(paths).toContain('directors.1.email');
        expect(paths).toContain('directors.1.mobile');
    });
});

describe('Registered office (on every KYC step)', () => {
    const kyc = getStepSchemas(EntityType.OPC)[1];
    const base = { director: person(), nominee: person() };

    it('requires the availability choice', async () => {
        expect(await pathsOf(kyc, base)).toContain('registeredOffice');
    });

    it('requires the full address only when the business has an office', async () => {
        expect(await pathsOf(kyc, { ...base, registeredOffice: 'not_have' })).toEqual([]);

        const paths = await pathsOf(kyc, { ...base, registeredOffice: 'have', registeredOfficeAddress: {} });
        ['line1', 'pincode', 'area', 'city', 'state', 'landlordName'].forEach(f =>
            expect(paths).toContain(`registeredOfficeAddress.${f}`)
        );
    });

    it('caps address lines at 25 characters and validates an overridden business contact', async () => {
        const errors = await errorsOf(kyc, {
            ...base,
            registeredOffice: 'have',
            registeredOfficeAddress: {
                line1: 'A'.repeat(26),
                pincode: '012345',
                area: 'Saket',
                city: 'Delhi',
                state: 'Delhi',
                landlordName: 'R Sharma',
                businessMobile: '123',
                businessEmail: 'not-an-email',
            },
        });

        expect(errors).toEqual(
            expect.arrayContaining([
                { path: 'registeredOfficeAddress.line1', message: 'Maximum 25 characters' },
                {
                    path: 'registeredOfficeAddress.pincode',
                    message: 'Please enter a valid 6-digit pincode',
                },
                expect.objectContaining({ path: 'registeredOfficeAddress.businessMobile' }),
                expect.objectContaining({ path: 'registeredOfficeAddress.businessEmail' }),
            ])
        );
    });
});

describe('OPC — Director & Nominee (KYC) step', () => {
    const kyc = getStepSchemas(EntityType.OPC)[1];

    it('accepts a distinct director and nominee', async () => {
        expect(await pathsOf(kyc, { ...office, director: person(), nominee: person() })).toEqual([]);
    });

    it('rejects a nominee with the same PAN as the director', async () => {
        const director = person();
        const nominee = person({ pan: director.pan, verifiedPan: director.pan });

        expect(await messageAt(kyc, { ...office, director, nominee }, 'nominee.pan')).toBe(
            'The nominee cannot have the same PAN as the director'
        );
    });

    it('keeps the 25-character address-line cap for the nominee but not the director', async () => {
        const longAddress = {
            line1: 'A'.repeat(30),
            pincode: '110003',
            city: 'Delhi',
            state: 'Delhi',
            durationYears: '1',
            durationMonths: '0',
        };

        const paths = await pathsOf(kyc, {
            ...office,
            director: person({ address: longAddress }),
            nominee: person({ address: longAddress }),
        });

        expect(paths).toContain('nominee.address.line1');
        expect(paths).not.toContain('director.address.line1');
    });

    it('rejects a nominee email that duplicates the director', async () => {
        const director = person();

        expect(
            await pathsOf(kyc, { ...office, director, nominee: person({ email: director.email.toUpperCase() }) })
        ).toContain('nominee.email');
    });
});

describe('LLP — Designated Partners step', () => {
    const kyc = getStepSchemas(EntityType.LLP)[1];

    it('accepts two Indian designated partners', async () => {
        expect(
            await pathsOf(kyc, {
                ...office,
                directors: [
                    person({ promoterType: 'designated_partner' }),
                    person({ promoterType: 'designated_partner_representative' }),
                ],
            })
        ).toEqual([]);
    });

    it('asks for a designation (not a promoter type)', async () => {
        expect(
            await messageAt(
                kyc,
                { ...office, directors: [person(), person({ promoterType: 'designated_partner' })] },
                'directors.0.promoterType'
            )
        ).toBe('Please select the designation');
    });

    it('requires at least 2 designated partners', async () => {
        const errors = await errorsOf(kyc, {
            ...office,
            directors: [person({ promoterType: 'designated_partner' }), person({ promoterType: 'partner' })],
        });

        expect(errors).toContainEqual({
            path: 'directors',
            message: 'At least 2 Designated Partners are required',
        });
    });

    it('requires at least one Indian national', async () => {
        const foreigner = () =>
            person({
                nationality: 'foreign',
                pan: '',
                verifiedPan: '',
                passportNumber: 'P1234567',
                citizenship: 'US',
                promoterType: 'designated_partner',
            });

        expect(await errorsOf(kyc, { ...office, directors: [foreigner(), foreigner()] })).toContainEqual({
            path: 'directors',
            message: 'At least one partner must be an Indian national',
        });
    });
});

describe('Shareholding step', () => {
    const pvt = getStepSchemas(EntityType.PRIVATE_LIMITED)[2];
    const opc = getStepSchemas(EntityType.OPC)[2];

    const pvtValues = (overrides: Record<string, unknown> = {}) => ({
        entityType: EntityType.PRIVATE_LIMITED,
        directors: [{}, {}],
        authorizedCapital: 100000,
        faceValuePerShare: 10,
        paidUpCapital: 100000,
        shareholding: { 0: { shares: 5000 }, 1: { shares: 5000 } },
        ...overrides,
    });

    it('accepts paid-up shares fully allotted across two shareholders', async () => {
        expect(await pathsOf(pvt, pvtValues())).toEqual([]);
    });

    it('accepts paid-up capital below the authorized capital when it is fully allotted', async () => {
        expect(
            await pathsOf(
                pvt,
                pvtValues({ paidUpCapital: 50000, shareholding: { 0: { shares: 2500 }, 1: { shares: 2500 } } })
            )
        ).toEqual([]);
    });

    it('requires an authorized capital of at least ₹1,00,000', async () => {
        expect(await messageAt(pvt, pvtValues({ authorizedCapital: 50000 }), 'authorizedCapital')).toBe(
            'Authorized capital must be at least ₹1,00,000'
        );
    });

    it('rejects paid-up capital above the authorized capital', async () => {
        expect(await messageAt(pvt, pvtValues({ paidUpCapital: 200000 }), 'paidUpCapital')).toMatch(
            /cannot exceed the authorized capital/
        );
    });

    it('requires paid-up capital to be a multiple of the face value', async () => {
        expect(await messageAt(pvt, pvtValues({ paidUpCapital: 99995 }), 'paidUpCapital')).toBe(
            'Paid-up capital must be a multiple of the face value (10)'
        );
    });

    it('requires every paid-up share to be allotted', async () => {
        expect(
            await messageAt(
                pvt,
                pvtValues({ shareholding: { 0: { shares: 5000 }, 1: { shares: 4000 } } }),
                'shareholdingSummary'
            )
        ).toBe('All paid-up shares must be allotted — total shares must equal 10,000');
    });

    it('flags a shareholder with no shares', async () => {
        expect(
            await messageAt(
                pvt,
                pvtValues({ shareholding: { 0: { shares: 10000 }, 1: { shares: 0 } } }),
                'shareholding.1.shares'
            )
        ).toBe('Enter the shares allotted');
    });

    it('skips an excluded director, but still needs 2 shareholders for Private Limited', async () => {
        const errors = await errorsOf(
            pvt,
            pvtValues({ shareholding: { 0: { shares: 10000 }, 1: { excluded: true } } })
        );

        expect(errors.map(e => e.path)).not.toContain('shareholding.1.shares');
        expect(errors).toContainEqual({
            path: 'shareholdingSummary',
            message: 'At least 2 shareholders are required',
        });
    });

    it('allows a single shareholder for an OPC', async () => {
        expect(
            await pathsOf(opc, {
                entityType: EntityType.OPC,
                director: {},
                authorizedCapital: 100000,
                faceValuePerShare: 10,
                paidUpCapital: 100000,
                shareholding: { 0: { shares: 10000 } },
            })
        ).toEqual([]);
    });

    it('requires the represented company details for a representative promoter', async () => {
        const paths = await pathsOf(
            pvt,
            pvtValues({
                directors: [{ promoterType: PROMOTER_ROLE.DIRECTOR_REPRESENTATIVE }, {}],
            })
        );

        ['country', 'name', 'cin', 'contact', 'registeredOffice'].forEach(f =>
            expect(paths).toContain(`directors.0.representedCompany.${f}`)
        );
        expect(paths.some(p => p.startsWith('directors.1.representedCompany'))).toBe(false);
    });
});

describe('Documents step', () => {
    const opcDocs = getStepSchemas(EntityType.OPC)[3];
    const proprietorshipDocs = getStepSchemas(EntityType.PROPRIETORSHIP)[4];
    const requiredService = serviceDocFields().filter(f => f.required);
    const opcPersonDocs = personRequiredDocs('indian', 'director', false, EntityType.OPC);

    const allServiceDocs = () =>
        Object.fromEntries(requiredService.map(f => [f.name.split('.').pop(), `${f.name}.pdf`]));
    const allPersonDocs = () => Object.fromEntries(opcPersonDocs.map(d => [d.key, `${d.key}.pdf`]));

    it('has at least one mandatory business document and person document to check', () => {
        expect(requiredService.length).toBeGreaterThan(0);
        expect(opcPersonDocs.length).toBeGreaterThan(0);
    });

    it('requires each mandatory business document', async () => {
        const errors = await errorsOf(proprietorshipDocs, {
            entityType: EntityType.PROPRIETORSHIP,
            documents: { service: {} },
        });

        requiredService.forEach(f =>
            expect(errors).toContainEqual({ path: f.name, message: `Please upload the ${f.label}` })
        );
    });

    it('does not ask a proprietorship for per-person KYC documents', async () => {
        expect(
            await pathsOf(proprietorshipDocs, {
                entityType: EntityType.PROPRIETORSHIP,
                director: { nationality: 'indian' },
                documents: { service: allServiceDocs() },
            })
        ).toEqual([]);
    });

    it('requires the OPC director’s KYC documents', async () => {
        const paths = await pathsOf(opcDocs, {
            entityType: EntityType.OPC,
            director: { nationality: 'indian' },
            documents: { service: allServiceDocs() },
        });

        opcPersonDocs.forEach(d => expect(paths).toContain(`documents.director.${d.key}`));
    });

    it('accepts uploaded (filename) documents', async () => {
        expect(
            await pathsOf(opcDocs, {
                entityType: EntityType.OPC,
                director: { nationality: 'indian' },
                documents: { service: allServiceDocs(), director: allPersonDocs() },
            })
        ).toEqual([]);
    });

    it('blocks Next while a document has not finished uploading to the vendor', async () => {
        const [first] = opcPersonDocs;
        const errors = await errorsOf(opcDocs, {
            entityType: EntityType.OPC,
            director: { nationality: 'indian' },
            documents: {
                service: allServiceDocs(),
                director: { ...allPersonDocs(), [first.key]: { name: 'a.pdf', base64: 'AAA' } },
            },
        });

        expect(errors).toContainEqual({
            path: `documents.director.${first.key}`,
            message: 'This document hasn’t finished uploading — please wait for it to upload or re-upload it.',
        });
    });
});
