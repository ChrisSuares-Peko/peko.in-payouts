import { describe, expect, it } from 'vitest';

import { parseKybStatus } from '../../utils/kybStatus';
import { COMPLETE_DETAILS, EMPTY_DETAILS, statusOf, uploadedOf } from '../fixtures/kyb';

const COMPLETE_STATUS = statusOf({
    status: 'REJECTED',
    businessType: 'PRIVATE_LIMITED',
    kybReference: 'KYB0A1B2C3D4E',
    rejectionReason: 'Blurred PAN.',
    submittedAt: '2026-12-08T09:15:00.000Z',
    reviewedAt: '2026-12-09T10:30:00.000Z',
    details: { ...COMPLETE_DETAILS, documentDetails: { cin: 'U12345MH2024PTC123456' } },
    documents: { PaymentLink_Business_Pan: uploadedOf('pan.pdf', 2048) },
    totalUsedBytes: 2048,
});

describe('parseKybStatus', () => {
    it('keeps a complete status as it is', () => {
        expect(parseKybStatus(COMPLETE_STATUS)).toEqual(COMPLETE_STATUS);
    });

    it('fills in empty details and documents when the response leaves them out', () => {
        const response: Record<string, unknown> = {
            ...statusOf({ status: 'SUBMITTED', editable: false }),
        };
        delete response.details;
        delete response.documents;

        expect(parseKybStatus(response)).toEqual(
            statusOf({
                status: 'SUBMITTED',
                editable: false,
                details: EMPTY_DETAILS,
                documents: {},
            })
        );
    });

    it('fills in the sections a partial details object leaves out', () => {
        const parsed = parseKybStatus({
            ...statusOf(),
            details: { basicInformation: COMPLETE_DETAILS.basicInformation },
        });

        expect(parsed && parsed.details).toEqual({
            ...EMPTY_DETAILS,
            basicInformation: COMPLETE_DETAILS.basicInformation,
        });
    });

    it('drops sections and answers that are not text', () => {
        const parsed = parseKybStatus({
            ...statusOf(),
            details: {
                basicInformation: ['Acme Traders'],
                businessDetails: 'ABCDE1234F',
                address: { city: 'Bengaluru', pincode: 560038, landmark: null },
                bankDetails: null,
            },
        });

        expect(parsed && parsed.details).toEqual({
            ...EMPTY_DETAILS,
            address: { city: 'Bengaluru' },
        });
    });

    it('keeps only documents that are records and fills their missing fields', () => {
        const parsed = parseKybStatus({
            ...statusOf(),
            documents: {
                PaymentLink_Pan_Card: { sizeBytes: 'big' },
                PaymentLink_Business_Pan: null,
                PaymentLink_Signatory_Authority: 'signed.pdf',
            },
        });

        expect(parsed && parsed.documents).toEqual({
            PaymentLink_Pan_Card: {
                fileName: null,
                documentType: '',
                sizeBytes: 0,
                uploadedAt: '',
            },
        });
    });

    it('treats documents sent as a list as no documents', () => {
        const parsed = parseKybStatus({ ...statusOf(), documents: [uploadedOf('pan.pdf')] });

        expect(parsed && parsed.documents).toEqual({});
    });

    it('replaces text fields and byte counts of the wrong type', () => {
        const parsed = parseKybStatus({
            ...statusOf(),
            businessType: 7,
            kybReference: {},
            totalUsedBytes: -1,
            maxTotalBytes: Number.POSITIVE_INFINITY,
        });

        expect(parsed).toMatchObject({
            businessType: null,
            kybReference: null,
            totalUsedBytes: 0,
            maxTotalBytes: 0,
        });
    });

    it.each([
        ['nothing', undefined],
        ['null', null],
        ['a list', [statusOf()]],
        ['text', 'PENDING'],
        ['an unknown status', { ...statusOf(), status: 'APPROVED' }],
        ['no status', { ...statusOf(), status: undefined }],
        ['no editable flag', { ...statusOf(), editable: undefined }],
        ['an editable flag that is not a boolean', { ...statusOf(), editable: 'true' }],
    ])('refuses %s', (_label, data) => {
        expect(parseKybStatus(data)).toBeNull();
    });
});
