export const MAX_KYC_PEOPLE = 10;

export const PEOPLE_KYC_MAX_BYTES = 20 * 1024 * 1024;

export const KYC_SOURCE_MAX_BYTES = 50 * 1024 * 1024;

export const KYC_FILE_HINTS = {
    pan: 'PDF, JPG, PNG or TIFF.',
    idDocument:
        'Any one of: Aadhaar (masked to the last 4 digits), passport, voter ID, driving licence, NREGA job card or NPR letter. PDF, JPG, PNG or TIFF.',
};

export interface PeopleKycConfig {
    title: string;
    personLabel: string;
    intro: string;
    summary: string;
    coverTitle: string;
    outputName: string;
}

const PEOPLE_KYC_DOCUMENTS: Partial<Record<string, PeopleKycConfig>> = {
    KYC_OF_BENEFICIAL_OWNER_MANAGERS_OFFICERS: {
        title: "Beneficial owners' KYC",
        personLabel: 'Beneficial owner',
        intro: 'Include each beneficial owner, manager or officer who acts for the business.',
        summary: `Add up to ${MAX_KYC_PEOPLE} people with their PAN card and one ID document. We combine them into one PDF.`,
        coverTitle: 'KYC of beneficial owners, managers and officers',
        outputName: 'beneficial-owners-kyc.pdf',
    },
    KYC_OF_DESIGNATED_PARTNERS: {
        title: "Designated partners' KYC",
        personLabel: 'Designated partner',
        intro: 'Include each designated partner of the LLP.',
        summary: `Add up to ${MAX_KYC_PEOPLE} designated partners with their PAN card and one ID document. We combine them into one PDF.`,
        coverTitle: 'KYC of designated partners',
        outputName: 'designated-partners-kyc.pdf',
    },
};

export const peopleKycConfigFor = (fileName: string): PeopleKycConfig | undefined =>
    PEOPLE_KYC_DOCUMENTS[fileName];

export interface PlacedDocument {
    firstPage: number;
    pageCount: number;
}

export const pageRangeLabel = ({ firstPage, pageCount }: PlacedDocument): string =>
    pageCount > 1 ? `Pages ${firstPage}–${firstPage + pageCount - 1}` : `Page ${firstPage}`;

export const peopleCountLabel = (count: number): string =>
    `${count} ${count === 1 ? 'person' : 'people'}`;

export const runInSequence = <T, R>(
    items: T[],
    task: (item: T, index: number) => Promise<R>
): Promise<R[]> =>
    items.reduce<Promise<R[]>>(
        (previous, item, index) =>
            previous.then(async results => [...results, await task(item, index)]),
        Promise.resolve([])
    );
