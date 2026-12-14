import { describe, expect, it } from 'vitest';

import { PostpaidApplication, PostpaidWallet } from '../../types';
import {
    applicationPath,
    applyLandingPath,
    applyStepPath,
    stageIndexOf,
    uploadedByType,
} from '../../utils/applicationMeta';
import { firstIncompleteStep, resolveEntryRoute } from '../../utils/entry';
import { buildPrefill, hasPrefilledField, prefilledValues } from '../../utils/prefill';
import { dashboardPath } from '../../utils/walletMeta';

const form: PostpaidApplication['form'] = {
    id: '6',
    name: 'Form',
    version: 1,
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
            prefillFrom: 'corporate.name',
        },
        {
            key: 'gstin',
            section: 'company',
            type: 'text',
            label: 'GSTIN',
            prefillFrom: 'corporate.gstin',
        },
        {
            key: 'city',
            section: 'company',
            type: 'text',
            label: 'City',
            prefillFrom: 'corporate.address.city',
        },
        {
            key: 'signatoryName',
            section: 'signatory',
            type: 'text',
            label: 'Signatory',
            required: true,
        },
        {
            key: 'consentTerms',
            section: 'consents',
            type: 'consent',
            label: 'I agree',
            required: true,
        },
    ],
    requiredDocuments: [{ documentType: 'pan', step: 'documents', label: 'PAN', required: true }],
    layout: {
        sections: [
            { key: 'company', step: 'business', title: 'Company' },
            { key: 'signatory', step: 'signatory', title: 'Signatory' },
            { key: 'consents', step: 'signatory', title: 'Consents' },
        ],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

const draft = (over: Partial<PostpaidApplication> = {}): PostpaidApplication => ({
    id: '5',
    reference: 'PPA-5',
    status: 'draft',
    stage: null,
    formId: '6',
    formVersion: 1,
    answers: {},
    documents: [],
    remarks: null,
    draftSavedAt: null,
    submittedAt: null,
    timeline: [],
    requests: [],
    offer: null,
    account: null,
    reapplyFrom: null,
    form,
    ...over,
});

describe('resolveEntryRoute', () => {
    it('sends a new corporate to the landing', () => {
        expect(resolveEntryRoute(null)).toBe(applyLandingPath());
    });

    it('sends a corporate with a credit account to the Postpaid home, whatever the application says', () => {
        const wallet = { id: '7', status: 'frozen' } as PostpaidWallet;

        expect(resolveEntryRoute(null, wallet)).toBe(dashboardPath());
        expect(resolveEntryRoute(draft({ status: 'approved', stage: 'agreement' }), wallet)).toBe(
            dashboardPath()
        );
    });

    it('sends a draft to the first step that still misses something', () => {
        expect(firstIncompleteStep(draft())).toBe('business');
        expect(firstIncompleteStep(draft({ answers: { companyName: 'Acme' } }))).toBe('documents');
        expect(
            firstIncompleteStep(
                draft({
                    answers: { companyName: 'Acme' },
                    documents: [
                        {
                            id: '1',
                            documentType: 'pan',
                            originalName: 'p.pdf',
                            status: 'rejected',
                            uploadedAt: 't',
                        },
                    ],
                })
            )
        ).toBe('documents');
        expect(
            firstIncompleteStep(
                draft({
                    answers: { companyName: 'Acme' },
                    documents: [
                        {
                            id: '1',
                            documentType: 'pan',
                            originalName: 'p.pdf',
                            status: 'uploaded',
                            uploadedAt: 't',
                        },
                    ],
                })
            )
        ).toBe('signatory');
        expect(
            firstIncompleteStep(
                draft({
                    answers: { companyName: 'Acme', signatoryName: 'A', consentTerms: true },
                    documents: [
                        {
                            id: '1',
                            documentType: 'pan',
                            originalName: 'p.pdf',
                            status: 'uploaded',
                            uploadedAt: 't',
                        },
                    ],
                })
            )
        ).toBe('review');
        expect(resolveEntryRoute(draft())).toBe(applyStepPath('business'));
    });

    it('sends every other status to the status page', () => {
        expect(resolveEntryRoute(draft({ status: 'submitted', stage: 'submitted' }))).toBe(
            applicationPath()
        );
        expect(resolveEntryRoute(draft({ status: 'rejected', stage: 'approval' }))).toBe(
            applicationPath()
        );
    });
});

describe('applicationMeta', () => {
    it('maps stages to step indexes and groups documents by slot', () => {
        expect(stageIndexOf(null)).toBe(-1);
        expect(stageIndexOf('review')).toBe(1);
        expect(stageIndexOf('active')).toBe(4);
        expect(
            uploadedByType(
                draft({
                    documents: [
                        {
                            id: '1',
                            documentType: 'pan',
                            originalName: 'a',
                            status: 'uploaded',
                            uploadedAt: 't',
                        },
                        {
                            id: '2',
                            documentType: 'pan',
                            originalName: 'b',
                            status: 'uploaded',
                            uploadedAt: 't',
                        },
                    ],
                })
            ).pan
        ).toHaveLength(2);
        expect(applyStepPath('review')).toBe('/postpaid/apply/review');
    });
});

describe('prefill', () => {
    it('builds the prefill map from the profile and joins the address lines', () => {
        expect(
            buildPrefill({
                companyName: ' Acme ',
                gstNumber: '29ABCDE1234F1Z5',
                panNumber: '',
                address: {
                    addressLine1: '12 MG Road',
                    addressLine2: 'Floor 3',
                    city: 'Bengaluru',
                    state: 'Karnataka',
                    pincode: '560001',
                },
            })
        ).toEqual({
            'corporate.name': 'Acme',
            'corporate.gstin': '29ABCDE1234F1Z5',
            'corporate.address.line': '12 MG Road, Floor 3',
            'corporate.address.city': 'Bengaluru',
            'corporate.address.state': 'Karnataka',
            'corporate.address.pinCode': '560001',
        });
        expect(buildPrefill({})).toEqual({});
    });

    it('prefills by field source, lets saved answers win and reports when anything was prefilled', () => {
        const prefill = { 'corporate.name': 'Acme', 'corporate.address.city': 'Bengaluru' };

        expect(prefilledValues(form, prefill, { city: 'Mumbai' })).toEqual({
            companyName: 'Acme',
            gstin: '',
            city: 'Mumbai',
            signatoryName: '',
            consentTerms: false,
        });
        expect(hasPrefilledField(form, prefill)).toBe(true);
        expect(hasPrefilledField(form, {})).toBe(false);
    });
});
