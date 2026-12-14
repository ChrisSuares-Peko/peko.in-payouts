import { PDFDocument } from 'pdf-lib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    COMPRESSION_LEVELS,
    KycPacketError,
    buildKycPacket,
    kycFileProblem,
    kycPacketErrorMessage,
} from '../../utils/kycPacket';
import {
    KycFileError,
    RasterPage,
    rasterizeImageFile,
    rasterizePdf,
    shrinkRasterPage,
} from '../../utils/kycRaster';
import { readFileAsBytes } from '../../utils/onboarding';
import {
    PeopleKycConfig,
    pageRangeLabel,
    peopleKycConfigFor,
    runInSequence,
} from '../../utils/peopleKyc';

vi.mock('../../utils/kycRaster', () => ({
    KycFileError: class extends Error {
        reason: string;

        constructor(reason: string) {
            super(reason);
            this.reason = reason;
        }
    },
    rasterizeImageFile: vi.fn(),
    rasterizePdf: vi.fn(),
    shrinkRasterPage: vi.fn(),
}));

const TINY_JPEG = Uint8Array.from(
    atob(
        '/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAABKADAAQAAAABAAAAAgAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAAgAEAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMABgYGBgYGCgYGCg4KCgoOEg4ODg4SFxISEhISFxwXFxcXFxccHBwcHBwcHCIiIiIiIicnJycnLCwsLCwsLCwsLP/bAEMBBwcHCwoLEwoKEy4fGh8uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLv/dAAQAAf/aAAwDAQACEQMRAD8A5yiiivEP1A//2Q=='
    ),
    char => char.charCodeAt(0)
);

const ENCRYPTED_PDF = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj',
    `4 0 obj << /Filter /Standard /V 1 /R 2 /O <${'0'.repeat(64)}> /U <${'0'.repeat(64)}> /P -4 >> endobj`,
    'trailer << /Root 1 0 R /Encrypt 4 0 R >>',
    '%%EOF',
].join('\n');

const BENEFICIAL_OWNERS = peopleKycConfigFor(
    'KYC_OF_BENEFICIAL_OWNER_MANAGERS_OFFICERS'
) as PeopleKycConfig;

const jpegBytes = (padding = 0) => {
    const bytes = new Uint8Array(TINY_JPEG.length + padding);
    bytes.set(TINY_JPEG);
    return bytes;
};

const jpegPage = (width: number, height: number, padding = 0): RasterPage => ({
    image: new Blob([jpegBytes(padding)], { type: 'image/jpeg' }),
    width,
    height,
});

const imageFile = (name: string, type = 'image/jpeg') => new File(['image'], name, { type });

const pdfFile = async (name: string, sizes: [number, number][], padding = 0) => {
    const document = await PDFDocument.create();
    sizes.forEach(size => document.addPage(size));
    if (padding) {
        const image = await document.embedJpg(jpegBytes(padding));
        document.getPage(0).drawImage(image, { x: 0, y: 0, width: 10, height: 10 });
    }
    return new File([new Uint8Array(await document.save())], name, { type: 'application/pdf' });
};

const pageSizesOf = async (file: File) => {
    const document = await PDFDocument.load(await readFileAsBytes(file));
    return document.getPages().map(page => {
        const { width, height } = page.getSize();
        return [Math.round(width), Math.round(height)];
    });
};

const A4_PORTRAIT = [595, 842];
const A4_LANDSCAPE = [842, 595];

beforeEach(() => {
    vi.resetAllMocks();
});

describe('people KYC slots', () => {
    it('collects people only for the beneficial owner and designated partner documents', () => {
        expect(BENEFICIAL_OWNERS.personLabel).toBe('Beneficial owner');
        expect(peopleKycConfigFor('KYC_OF_DESIGNATED_PARTNERS')?.personLabel).toBe(
            'Designated partner'
        );
        expect(peopleKycConfigFor('CERTIFICATE_OF_INCORPORATION')).toBeUndefined();
        expect(peopleKycConfigFor('pan_card')).toBeUndefined();
    });

    it('labels single pages and page ranges for the cover', () => {
        expect(pageRangeLabel({ firstPage: 2, pageCount: 1 })).toBe('Page 2');
        expect(pageRangeLabel({ firstPage: 3, pageCount: 3 })).toBe('Pages 3–5');
    });

    it('runs tasks one after another, keeping their order', async () => {
        const started: number[] = [];
        const results = await runInSequence([30, 0, 10], async (delay, index) => {
            started.push(index);
            await new Promise(resolve => setTimeout(resolve, delay));
            return delay * 2;
        });
        expect(started).toEqual([0, 1, 2]);
        expect(results).toEqual([60, 0, 20]);
    });
});

describe('checking a KYC file', () => {
    it('refuses unsupported and unreadable files with the reason', async () => {
        expect(await kycFileProblem(new File(['notes'], 'notes.txt', { type: 'text/plain' }))).toBe(
            'Only PDF, JPG, PNG or TIFF files can be uploaded.'
        );

        vi.mocked(rasterizeImageFile).mockRejectedValueOnce(new KycFileError('unreadable'));
        expect(await kycFileProblem(imageFile('blurred.jpg'))).toBe(
            'This file could not be read. Attach a clear PDF, JPG, PNG or TIFF file.'
        );

        vi.mocked(rasterizeImageFile).mockRejectedValueOnce(new KycFileError('oversized'));
        expect(await kycFileProblem(imageFile('huge.tif', 'image/tiff'))).toBe(
            'This image is too large to process. Attach a smaller scan.'
        );
    });

    it('takes a file over 5 MB, and refuses only one too large to process', async () => {
        const ofSize = (file: File, size: number) => {
            Object.defineProperty(file, 'size', { value: size });
            return file;
        };
        vi.mocked(rasterizeImageFile).mockResolvedValue([jpegPage(1000, 630)]);

        expect(
            await kycFileProblem(ofSize(imageFile('passport.jpg'), 12 * 1024 * 1024))
        ).toBeNull();
        expect(
            await kycFileProblem(ofSize(imageFile('scan.tif', 'image/tiff'), 50 * 1024 * 1024 + 1))
        ).toBe('This file is too large. Attach a smaller file.');
        expect(rasterizeImageFile).toHaveBeenCalledTimes(1);
    });

    it('asks to retry when the check itself failed, and checks again next time', async () => {
        const pan = imageFile('pan.jpg');
        vi.mocked(rasterizeImageFile)
            .mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'))
            .mockResolvedValueOnce([jpegPage(800, 500)]);

        expect(await kycFileProblem(pan)).toBe('We could not check this file. Please try again.');
        expect(await kycFileProblem(pan)).toBeNull();
        expect(rasterizeImageFile).toHaveBeenCalledTimes(2);
    });

    it('refuses a PDF that needs a password, and renders one that opens without it', async () => {
        const locked = new File([ENCRYPTED_PDF], 'e-pan.pdf', { type: 'application/pdf' });
        vi.mocked(rasterizePdf).mockRejectedValueOnce(new KycFileError('passwordProtected'));
        expect(await kycFileProblem(locked)).toBe(
            'This PDF is password-protected. Attach a copy without a password.'
        );
        expect(rasterizePdf).toHaveBeenCalledWith(expect.any(Uint8Array), COMPRESSION_LEVELS[0]);

        const restricted = new File([ENCRYPTED_PDF], 'aadhaar.pdf', { type: 'application/pdf' });
        const id = imageFile('passport.jpg');
        vi.mocked(rasterizePdf).mockResolvedValueOnce([jpegPage(1240, 1754)]);
        vi.mocked(rasterizeImageFile).mockResolvedValueOnce([jpegPage(1754, 1240)]);
        expect(await kycFileProblem(restricted)).toBeNull();

        const packet = await buildKycPacket(BENEFICIAL_OWNERS, [
            { name: 'Rahul Sharma', pan: restricted, idDocument: id },
        ]);

        expect(await pageSizesOf(packet)).toEqual([A4_PORTRAIT, A4_PORTRAIT, A4_LANDSCAPE]);
        expect(rasterizePdf).toHaveBeenCalledTimes(2);
    });
});

describe('combining KYC files', () => {
    it("puts a cover page first, then each person's PAN card and ID document in order", async () => {
        const rahulPan = await pdfFile('rahul-pan.pdf', [
            [300, 300],
            [300, 300],
        ]);
        const rahulId = imageFile('rahul-aadhaar.jpg');
        const priyaPan = imageFile('priya-pan.png', 'image/png');
        const priyaId = await pdfFile('priya-passport.pdf', [[400, 400]]);
        vi.mocked(rasterizeImageFile).mockImplementation(async file =>
            file === rahulId ? [jpegPage(2000, 1260)] : [jpegPage(1260, 2000)]
        );

        const packet = await buildKycPacket(BENEFICIAL_OWNERS, [
            { name: "Rahul D'Souza-Rao", pan: rahulPan, idDocument: rahulId },
            { name: 'Priya S. Nair', pan: priyaPan, idDocument: priyaId },
        ]);

        expect(packet.name).toBe('beneficial-owners-kyc.pdf');
        expect(packet.type).toBe('application/pdf');
        expect(await pageSizesOf(packet)).toEqual([
            A4_PORTRAIT,
            [300, 300],
            [300, 300],
            A4_LANDSCAPE,
            A4_PORTRAIT,
            [400, 400],
        ]);
        expect(rasterizePdf).not.toHaveBeenCalled();
        expect(shrinkRasterPage).not.toHaveBeenCalled();
    });

    it('reuses the check done when the file was attached', async () => {
        const pan = imageFile('pan.jpg');
        const id = imageFile('voter-id.jpg');
        vi.mocked(rasterizeImageFile).mockResolvedValue([jpegPage(1000, 630)]);

        expect(await kycFileProblem(pan)).toBeNull();
        expect(await kycFileProblem(id)).toBeNull();
        await buildKycPacket(BENEFICIAL_OWNERS, [{ name: 'Rahul Sharma', pan, idDocument: id }]);

        expect(rasterizeImageFile).toHaveBeenCalledTimes(2);
        expect(rasterizeImageFile).toHaveBeenCalledWith(pan, COMPRESSION_LEVELS[0]);
    });

    it('shrinks the images until the PDF fits, and explains when nothing fits', async () => {
        const pan = imageFile('pan.jpg');
        const id = imageFile('voter-id.jpg');
        const person = { name: 'Rahul Sharma', pan, idDocument: id };
        vi.mocked(rasterizeImageFile).mockResolvedValue([jpegPage(2000, 1260, 40_000)]);
        vi.mocked(shrinkRasterPage).mockImplementation(async (_page, options) =>
            jpegPage(options.maxSide, 800)
        );

        const packet = await buildKycPacket(BENEFICIAL_OWNERS, [person], 40_000);

        expect(packet.size).toBeLessThanOrEqual(40_000);
        expect(shrinkRasterPage).toHaveBeenCalledTimes(2);
        expect(shrinkRasterPage).toHaveBeenCalledWith(expect.anything(), COMPRESSION_LEVELS[1]);

        vi.mocked(shrinkRasterPage).mockImplementation(async page => page);
        const failure = await buildKycPacket(BENEFICIAL_OWNERS, [person], 40_000).catch(
            error => error
        );
        expect(failure).toBeInstanceOf(KycPacketError);
        expect(kycPacketErrorMessage(failure)).toBe(
            'The combined PDF is too large even after compression. Attach smaller files or fewer pages.'
        );
    });

    it('keeps a combined PDF over 5 MB as it is', async () => {
        const pan = imageFile('pan.jpg');
        const id = imageFile('passport.jpg');
        vi.mocked(rasterizeImageFile)
            .mockResolvedValueOnce([jpegPage(2000, 1260, 6_000_000)])
            .mockResolvedValueOnce([jpegPage(1000, 630)]);

        const packet = await buildKycPacket(BENEFICIAL_OWNERS, [
            { name: 'Rahul Sharma', pan, idDocument: id },
        ]);

        expect(packet.size).toBeGreaterThan(5 * 1024 * 1024);
        expect(shrinkRasterPage).not.toHaveBeenCalled();
    });

    it('renders a large PDF as images when the PDF as it is would not fit', async () => {
        const pan = await pdfFile('scanned-pan.pdf', [[595, 842]], 600_000);
        const id = imageFile('voter-id.jpg');
        vi.mocked(rasterizeImageFile).mockResolvedValue([jpegPage(1000, 630)]);
        vi.mocked(shrinkRasterPage).mockImplementation(async page => page);
        vi.mocked(rasterizePdf).mockResolvedValue([jpegPage(1131, 1600)]);

        const packet = await buildKycPacket(
            BENEFICIAL_OWNERS,
            [{ name: 'Rahul Sharma', pan, idDocument: id }],
            300_000
        );

        expect(packet.size).toBeLessThanOrEqual(300_000);
        expect(rasterizePdf).toHaveBeenCalledTimes(1);
        expect(rasterizePdf).toHaveBeenCalledWith(expect.any(Uint8Array), COMPRESSION_LEVELS[1]);
        expect(await pageSizesOf(packet)).toEqual([A4_PORTRAIT, A4_PORTRAIT, A4_LANDSCAPE]);
    });

    it('names the person and document when a file cannot be used', async () => {
        const pan = imageFile('pan.jpg');
        const id = imageFile('blurred-id.jpg');
        vi.mocked(rasterizeImageFile)
            .mockResolvedValueOnce([jpegPage(1000, 630)])
            .mockRejectedValueOnce(new KycFileError('unreadable'));

        const failure = await buildKycPacket(BENEFICIAL_OWNERS, [
            { name: 'Priya Nair', pan, idDocument: id },
        ]).catch(error => error);

        expect(kycPacketErrorMessage(failure)).toBe(
            'ID document of Priya Nair: This file could not be read. Attach a clear PDF, JPG, PNG or TIFF file.'
        );
        expect(kycPacketErrorMessage(new Error('boom'))).toBe(
            'We could not combine the documents. Please try again.'
        );
    });
});
