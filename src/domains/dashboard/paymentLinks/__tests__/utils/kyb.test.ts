import { describe, expect, it } from 'vitest';

import {
    acceptAttribute,
    firstIncompleteStepIndex,
    isStepComplete,
    kybFileError,
    missingRequiredDocuments,
    stepFields,
    toFormValues,
    toPayload,
    uploadedBytes,
} from '../../utils/kyb';
import {
    ADDRESS_STEP,
    BASIC_INFORMATION_STEP,
    BUSINESS_DETAILS_STEP,
    CERTIFICATE_OF_INCORPORATION,
    COMPANY_PAN,
    COMPLETE_DETAILS,
    EMPTY_DETAILS,
    KYB_FORM,
    MB,
    PAN_CARD,
    SIGNATORY_AUTHORITY,
    documentOf,
    uploadedOf,
} from '../fixtures/kyb';

const ACCEPTED_FORMATS = ['pdf', 'jpg', 'jpeg', 'png'];
const WRONG_FORMAT = 'Please upload the document as a PDF, JPG or PNG file.';
const PRIVATE_LIMITED_DOCUMENTS = [SIGNATORY_AUTHORITY, CERTIFICATE_OF_INCORPORATION, COMPANY_PAN];

const fileOf = (name: string, size: number) => {
    const file = new File(['x'], name);
    Object.defineProperty(file, 'size', { value: size });
    return file;
};

const fileErrorOf = (
    file: File,
    uploaded: Parameters<typeof kybFileError>[0]['uploaded'] = {},
    document = COMPANY_PAN
) =>
    kybFileError({
        file,
        document,
        documents: PRIVATE_LIMITED_DOCUMENTS,
        uploaded,
        acceptedFormats: ACCEPTED_FORMATS,
        maxTotalBytes: 20 * MB,
    });

describe('stepFields', () => {
    it('lists the fields of every group in order', () => {
        expect(stepFields(BUSINESS_DETAILS_STEP).map(field => field.name)).toEqual([
            'businessPan',
            'incorporationDate',
            'businessDescription',
        ]);
    });
});

describe('toFormValues', () => {
    const fields = stepFields(BUSINESS_DETAILS_STEP);

    it('starts every field empty when nothing is saved', () => {
        expect(toFormValues(fields, null)).toEqual({
            businessPan: '',
            incorporationDate: '',
            businessDescription: '',
        });
    });

    it('shows a saved date the way the date picker writes it', () => {
        expect(
            toFormValues(fields, { businessPan: 'ABCDE1234F', incorporationDate: '2020-04-15' })
        ).toEqual({
            businessPan: 'ABCDE1234F',
            incorporationDate: '15/04/2020',
            businessDescription: '',
        });
    });

    it('leaves a saved date it cannot read as it is, so validation can flag it', () => {
        expect(toFormValues(fields, { incorporationDate: '2020-02-30' }).incorporationDate).toBe(
            '2020-02-30'
        );
    });

    it('drops saved answers the step does not ask for', () => {
        expect(toFormValues(stepFields(ADDRESS_STEP), { city: 'Pune', state: 'Goa' })).toEqual({
            city: 'Pune',
            pincode: '',
        });
    });
});

describe('toPayload', () => {
    const fields = stepFields(BUSINESS_DETAILS_STEP);

    it('sends dates as ISO dates and leaves empty answers out', () => {
        expect(
            toPayload(fields, {
                businessPan: 'ABCDE1234F',
                incorporationDate: '15/04/2020',
                businessDescription: '',
            })
        ).toEqual({ businessPan: 'ABCDE1234F', incorporationDate: '2020-04-15' });
    });

    it('sends only the fields of the step', () => {
        expect(
            toPayload(stepFields(ADDRESS_STEP), { city: 'Pune', pincode: '411001', extra: 'x' })
        ).toEqual({ city: 'Pune', pincode: '411001' });
    });
});

describe('isStepComplete', () => {
    it('is false while the step has never been saved', () => {
        expect(isStepComplete(ADDRESS_STEP, EMPTY_DETAILS)).toBe(false);
    });

    it('is false when a saved answer no longer passes validation', () => {
        expect(
            isStepComplete(ADDRESS_STEP, {
                ...COMPLETE_DETAILS,
                address: { city: 'Bengaluru', pincode: '060038' },
            })
        ).toBe(false);
    });

    it('is false when a required answer is missing', () => {
        expect(
            isStepComplete(BASIC_INFORMATION_STEP, {
                ...COMPLETE_DETAILS,
                basicInformation: { merchantName: 'Acme Traders', contactNumber: '9876543210' },
            })
        ).toBe(false);
    });

    it('is true once every answer is valid, with optional ones left out', () => {
        expect(isStepComplete(BUSINESS_DETAILS_STEP, COMPLETE_DETAILS)).toBe(true);
    });
});

describe('firstIncompleteStepIndex', () => {
    it('starts at the first step when nothing is saved', () => {
        expect(firstIncompleteStepIndex(KYB_FORM.steps, EMPTY_DETAILS)).toBe(0);
    });

    it('points at the first step that still needs answers', () => {
        expect(
            firstIncompleteStepIndex(KYB_FORM.steps, { ...COMPLETE_DETAILS, address: null })
        ).toBe(2);
    });

    it('points past the last step once every step is complete', () => {
        expect(firstIncompleteStepIndex(KYB_FORM.steps, COMPLETE_DETAILS)).toBe(4);
    });
});

describe('uploadedBytes', () => {
    const uploaded = {
        [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf', 2 * MB),
        [COMPANY_PAN.documentName]: uploadedOf('pan.pdf', 1 * MB),
        PaymentLink_Not_Needed: uploadedOf('old.pdf', 9 * MB),
    };

    it('adds up the uploaded documents the entity type needs', () => {
        expect(uploadedBytes(PRIVATE_LIMITED_DOCUMENTS, uploaded)).toBe(3 * MB);
    });

    it('leaves out the document being replaced', () => {
        expect(uploadedBytes(PRIVATE_LIMITED_DOCUMENTS, uploaded, COMPANY_PAN.documentName)).toBe(
            2 * MB
        );
    });
});

describe('kybFileError', () => {
    it.each(['pan.pdf', 'pan.jpg', 'pan.jpeg', 'pan.png', 'PAN.PDF', 'pan.v2.pdf'])(
        'accepts %s',
        name => {
            expect(fileErrorOf(fileOf(name, 1024))).toBeNull();
        }
    );

    it.each(['pan.docx', 'pan', 'pdf', 'pan.pdf.exe'])('rejects %s as the wrong format', name => {
        expect(fileErrorOf(fileOf(name, 1024))).toBe(WRONG_FORMAT);
    });

    it('rejects a file over the document limit and names the document and the limit', () => {
        expect(fileErrorOf(fileOf('pan.pdf', 5 * MB + 1))).toBe(
            'Company PAN must be 5 MB or smaller. Please upload a smaller file.'
        );
    });

    it('takes the limit from the document itself', () => {
        expect(
            fileErrorOf(fileOf('coi.pdf', 15 * MB), {}, CERTIFICATE_OF_INCORPORATION)
        ).toBeNull();
    });

    it('accepts a file exactly at the document limit', () => {
        expect(fileErrorOf(fileOf('pan.pdf', 5 * MB))).toBeNull();
    });

    it('reports the format before the size when both are wrong', () => {
        expect(fileErrorOf(fileOf('pan.docx', 5 * MB + 1))).toBe(WRONG_FORMAT);
    });

    it('rejects a file that would take the documents over the total limit', () => {
        expect(
            fileErrorOf(fileOf('pan.pdf', 4 * MB), {
                [CERTIFICATE_OF_INCORPORATION.documentName]: uploadedOf('coi.pdf', 17 * MB),
            })
        ).toBe(
            'Your documents would come to 21 MB, over the 20 MB total limit. Please remove some or use smaller files.'
        );
    });

    it('does not count the file being replaced towards the total', () => {
        expect(
            fileErrorOf(fileOf('pan.pdf', 3 * MB), {
                [CERTIFICATE_OF_INCORPORATION.documentName]: uploadedOf('coi.pdf', 17 * MB),
                [COMPANY_PAN.documentName]: uploadedOf('old-pan.pdf', 3 * MB),
            })
        ).toBeNull();
    });
});

describe('missingRequiredDocuments', () => {
    const optional = documentOf('PaymentLink_Optional', 'Optional document', { required: false });
    const documents = [SIGNATORY_AUTHORITY, PAN_CARD, optional];

    it('lists the required documents that have not been uploaded, in checklist order', () => {
        expect(missingRequiredDocuments(documents, {})).toEqual([SIGNATORY_AUTHORITY, PAN_CARD]);
    });

    it('ignores optional documents and the ones already uploaded', () => {
        expect(
            missingRequiredDocuments(documents, {
                [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf'),
            })
        ).toEqual([PAN_CARD]);
    });

    it('is empty once every required document is uploaded', () => {
        expect(
            missingRequiredDocuments(documents, {
                [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf'),
                [PAN_CARD.documentName]: uploadedOf('pan.pdf'),
            })
        ).toEqual([]);
    });
});

describe('acceptAttribute', () => {
    it('turns the accepted formats into a file input accept list', () => {
        expect(acceptAttribute(ACCEPTED_FORMATS)).toBe('.pdf,.jpg,.jpeg,.png');
    });

    it('is empty when no format is accepted', () => {
        expect(acceptAttribute([])).toBe('');
    });
});
