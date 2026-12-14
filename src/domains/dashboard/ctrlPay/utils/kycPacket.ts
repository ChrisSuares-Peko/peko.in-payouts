import type { PDFDocument, PDFFont, PDFPage } from 'pdf-lib';

import { formattedTimetoText } from '@utils/dateFormat';

import {
    KycFileError,
    KycFileFailure,
    RasterOptions,
    RasterPage,
    rasterizeImageFile,
    rasterizePdf,
    shrinkRasterPage,
} from './kycRaster';
import { documentTypeProblem, readFileAsBytes } from './onboarding';
import {
    KYC_SOURCE_MAX_BYTES,
    PEOPLE_KYC_MAX_BYTES,
    PeopleKycConfig,
    PlacedDocument,
    pageRangeLabel,
    peopleCountLabel,
    runInSequence,
} from './peopleKyc';

export interface KycPerson {
    name: string;
    pan: File;
    idDocument: File;
}

type PreparedKycFile = { kind: 'pdf'; file: File } | { kind: 'raster'; pages: RasterPage[] };

interface CompressionLevel extends RasterOptions {
    rasterizePdfsOver: number;
}

export const COMPRESSION_LEVELS: CompressionLevel[] = [
    { maxSide: 2000, quality: 0.85, rasterizePdfsOver: Infinity },
    { maxSide: 1600, quality: 0.7, rasterizePdfsOver: 512 * 1024 },
    { maxSide: 1200, quality: 0.55, rasterizePdfsOver: 128 * 1024 },
];

const [SOURCE_LEVEL] = COMPRESSION_LEVELS;

export const KYC_FILE_MESSAGES: Record<KycFileFailure | 'tooLarge' | 'unchecked', string> = {
    unreadable: 'This file could not be read. Attach a clear PDF, JPG, PNG or TIFF file.',
    passwordProtected: 'This PDF is password-protected. Attach a copy without a password.',
    oversized: 'This image is too large to process. Attach a smaller scan.',
    tooLarge: 'This file is too large. Attach a smaller file.',
    unchecked: 'We could not check this file. Please try again.',
};

export const KYC_PACKET_MESSAGES = {
    tooLarge:
        'The combined PDF is too large even after compression. Attach smaller files or fewer pages.',
    failed: 'We could not combine the documents. Please try again.',
    fileNotAdded: 'This file could not be added. Attach it again or use a different file.',
};

export class KycPacketError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'KycPacketError';
    }
}

const loadPdfLib = () => import('pdf-lib');

type PdfLib = Awaited<ReturnType<typeof loadPdfLib>>;

const fileProblemMessage = (error: unknown): string =>
    error instanceof KycFileError ? KYC_FILE_MESSAGES[error.reason] : KYC_FILE_MESSAGES.unchecked;

const preparePdf = async (file: File): Promise<PreparedKycFile> => {
    const { PDFDocument: PdfDocument } = await loadPdfLib();
    const bytes = await readFileAsBytes(file);
    let pageCount: number;
    try {
        const source = await PdfDocument.load(bytes, { updateMetadata: false });
        pageCount = source.getPageCount();
    } catch {
        return { kind: 'raster', pages: await rasterizePdf(bytes, SOURCE_LEVEL) };
    }
    if (pageCount === 0) throw new KycFileError('unreadable');
    return { kind: 'pdf', file };
};

const prepareFile = async (file: File): Promise<PreparedKycFile> =>
    file.type === 'application/pdf'
        ? preparePdf(file)
        : { kind: 'raster', pages: await rasterizeImageFile(file, SOURCE_LEVEL) };

const preparedFiles = new WeakMap<File, Promise<PreparedKycFile>>();

const prepareKycFile = (file: File): Promise<PreparedKycFile> => {
    const cached = preparedFiles.get(file);
    if (cached) return cached;
    const preparing = prepareFile(file);
    preparedFiles.set(file, preparing);
    preparing.catch(() => preparedFiles.delete(file));
    return preparing;
};

export const kycFileProblem = async (file: File): Promise<string | null> => {
    const problem = documentTypeProblem(file);
    if (problem) return problem;
    if (file.size > KYC_SOURCE_MAX_BYTES) return KYC_FILE_MESSAGES.tooLarge;
    try {
        await prepareKycFile(file);
        return null;
    } catch (error) {
        return fileProblemMessage(error);
    }
};

const A4: [number, number] = [595.28, 841.89];

const PAGE_MARGIN = 36;

const appendRaster = async (packet: PDFDocument, pages: RasterPage[]): Promise<number> => {
    await runInSequence(pages, async page => {
        const image = await packet.embedJpg(await readFileAsBytes(page.image));
        const [width, height] = page.width > page.height ? [A4[1], A4[0]] : A4;
        const target = packet.addPage([width, height]);
        const scale = Math.min(
            (width - 2 * PAGE_MARGIN) / image.width,
            (height - 2 * PAGE_MARGIN) / image.height
        );
        target.drawImage(image, {
            x: (width - image.width * scale) / 2,
            y: (height - image.height * scale) / 2,
            width: image.width * scale,
            height: image.height * scale,
        });
    });
    return pages.length;
};

const copyPdf = async (pdfLib: PdfLib, packet: PDFDocument, bytes: Uint8Array) => {
    const source = await pdfLib.PDFDocument.load(bytes, { updateMetadata: false });
    const pages = await packet.copyPages(source, source.getPageIndices());
    pages.forEach(page => packet.addPage(page));
    return pages.length;
};

const appendPdf = async (
    pdfLib: PdfLib,
    packet: PDFDocument,
    file: File,
    level: CompressionLevel
): Promise<number> => {
    const bytes = await readFileAsBytes(file);
    if (file.size > level.rasterizePdfsOver) {
        const pages = await rasterizePdf(bytes, level).catch(() => null);
        if (pages) return appendRaster(packet, pages);
    }
    try {
        return await copyPdf(pdfLib, packet, bytes);
    } catch {
        return appendRaster(packet, await rasterizePdf(bytes, level));
    }
};

const appendPrepared = async (
    pdfLib: PdfLib,
    packet: PDFDocument,
    source: PreparedKycFile,
    level: CompressionLevel
): Promise<PlacedDocument> => {
    const firstPage = packet.getPageCount() + 1;
    if (source.kind === 'pdf') {
        return { firstPage, pageCount: await appendPdf(pdfLib, packet, source.file, level) };
    }
    const pages =
        level === SOURCE_LEVEL
            ? source.pages
            : await runInSequence(source.pages, page =>
                  shrinkRasterPage(page, level).catch(() => page)
              );
    return { firstPage, pageCount: await appendRaster(packet, pages) };
};

interface KycDocumentEntry {
    person: KycPerson;
    label: string;
    file: File;
}

const documentsOf = (people: KycPerson[]): KycDocumentEntry[] =>
    people.flatMap(person => [
        { person, label: 'PAN card', file: person.pan },
        { person, label: 'ID document', file: person.idDocument },
    ]);

const documentProblem = (entry: KycDocumentEntry, message: string) =>
    new KycPacketError(`${entry.label} of ${entry.person.name}: ${message}`);

interface CoverRow {
    name: string;
    pan: PlacedDocument;
    idDocument: PlacedDocument;
}

const COVER = {
    left: 56,
    top: 72,
    rowHeight: 26,
    columns: { index: 56, name: 84, pan: 352, idDocument: 452 },
    nameWidth: 256,
};

const fitText = (font: PDFFont, text: string, size: number, maxWidth: number): string => {
    if (font.widthOfTextAtSize(text, size) <= maxWidth) return text;
    let fitted = text;
    while (fitted.length > 1 && font.widthOfTextAtSize(`${fitted}…`, size) > maxWidth) {
        fitted = fitted.slice(0, -1);
    }
    return `${fitted.trimEnd()}…`;
};

const drawCover = async (
    pdfLib: PdfLib,
    packet: PDFDocument,
    cover: PDFPage,
    config: PeopleKycConfig,
    rows: CoverRow[]
) => {
    const regular = await packet.embedFont(pdfLib.StandardFonts.Helvetica);
    const bold = await packet.embedFont(pdfLib.StandardFonts.HelveticaBold);
    const muted = pdfLib.grayscale(0.4);
    const { width, height } = cover.getSize();
    const right = width - COVER.left;
    const titleY = height - COVER.top;
    cover.drawText(fitText(bold, config.coverTitle, 18, right - COVER.left), {
        x: COVER.left,
        y: titleY,
        size: 18,
        font: bold,
    });
    cover.drawText(
        `${peopleCountLabel(rows.length)} · Prepared on ${formattedTimetoText(new Date())}`,
        { x: COVER.left, y: titleY - 22, size: 10, font: regular, color: muted }
    );
    const headerY = titleY - 64;
    const headings: [keyof typeof COVER.columns, string][] = [
        ['index', '#'],
        ['name', 'Name'],
        ['pan', 'PAN card'],
        ['idDocument', 'ID document'],
    ];
    headings.forEach(([column, label]) =>
        cover.drawText(label, {
            x: COVER.columns[column],
            y: headerY,
            size: 10,
            font: bold,
            color: muted,
        })
    );
    cover.drawLine({
        start: { x: COVER.left, y: headerY - 10 },
        end: { x: right, y: headerY - 10 },
        thickness: 0.75,
        color: pdfLib.grayscale(0.8),
    });
    rows.forEach((row, index) => {
        const y = headerY - 34 - index * COVER.rowHeight;
        const cells: [keyof typeof COVER.columns, string][] = [
            ['index', String(index + 1)],
            ['name', fitText(regular, row.name, 11, COVER.nameWidth)],
            ['pan', pageRangeLabel(row.pan)],
            ['idDocument', pageRangeLabel(row.idDocument)],
        ];
        cells.forEach(([column, text]) =>
            cover.drawText(text, { x: COVER.columns[column], y, size: 11, font: regular })
        );
    });
};

const buildPacketBytes = async (
    pdfLib: PdfLib,
    config: PeopleKycConfig,
    people: KycPerson[],
    sources: Map<File, PreparedKycFile>,
    level: CompressionLevel
): Promise<Uint8Array> => {
    const packet = await pdfLib.PDFDocument.create();
    packet.setTitle(config.coverTitle);
    const cover = packet.addPage(A4);
    const placed = await runInSequence(documentsOf(people), async entry => {
        const source = sources.get(entry.file);
        if (!source) throw documentProblem(entry, KYC_PACKET_MESSAGES.fileNotAdded);
        try {
            return await appendPrepared(pdfLib, packet, source, level);
        } catch (error) {
            throw documentProblem(
                entry,
                error instanceof KycFileError
                    ? KYC_FILE_MESSAGES[error.reason]
                    : KYC_PACKET_MESSAGES.fileNotAdded
            );
        }
    });
    const rows = people.map((person, index) => ({
        name: person.name,
        pan: placed[index * 2],
        idDocument: placed[index * 2 + 1],
    }));
    await drawCover(pdfLib, packet, cover, config, rows);
    return packet.save({ useObjectStreams: true });
};

export const buildKycPacket = async (
    config: PeopleKycConfig,
    people: KycPerson[],
    maxBytes = PEOPLE_KYC_MAX_BYTES
): Promise<File> => {
    const pdfLib = await loadPdfLib();
    const prepared = await runInSequence(documentsOf(people), async entry => {
        try {
            return [entry.file, await prepareKycFile(entry.file)] as const;
        } catch (error) {
            throw documentProblem(entry, fileProblemMessage(error));
        }
    });
    const sources = new Map<File, PreparedKycFile>(prepared);
    const packet = await COMPRESSION_LEVELS.reduce<Promise<Uint8Array | null>>(
        async (previous, level) => {
            const fitted = await previous;
            if (fitted) return fitted;
            const bytes = await buildPacketBytes(pdfLib, config, people, sources, level);
            return bytes.length <= maxBytes ? bytes : null;
        },
        Promise.resolve(null)
    );
    if (!packet) throw new KycPacketError(KYC_PACKET_MESSAGES.tooLarge);
    return new File([new Uint8Array(packet)], config.outputName, { type: 'application/pdf' });
};

export const kycPacketErrorMessage = (error: unknown): string =>
    error instanceof KycPacketError ? error.message : KYC_PACKET_MESSAGES.failed;
