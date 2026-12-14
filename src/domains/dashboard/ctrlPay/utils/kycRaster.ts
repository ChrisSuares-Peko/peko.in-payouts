// eslint-disable-next-line import/extensions
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { IFD } from 'utif2';

import { readFileAsBytes } from './onboarding';
import { runInSequence } from './peopleKyc';

export type KycFileFailure = 'unreadable' | 'passwordProtected' | 'oversized';

export class KycFileError extends Error {
    readonly reason: KycFileFailure;

    constructor(reason: KycFileFailure) {
        super(reason);
        this.name = 'KycFileError';
        this.reason = reason;
    }
}

export interface RasterPage {
    image: Blob;
    width: number;
    height: number;
}

export interface RasterOptions {
    maxSide: number;
    quality: number;
}

const MAX_TIFF_PIXELS = 36_000_000;

const PAGE_BACKGROUND = 'white';

type Utif = typeof import('utif2');

const loadUtif = async (): Promise<Utif> => {
    const utifModule = await import('utif2');
    return (utifModule as unknown as { default?: Utif }).default ?? utifModule;
};

const fitSize = (width: number, height: number, maxSide: number) => {
    const scale = Math.min(1, maxSide / Math.max(width, height));
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
};

const createCanvas = (width: number, height: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new KycFileError('unreadable');
    return { canvas, context };
};

const releaseCanvas = (canvas: HTMLCanvasElement) => {
    canvas.width = 0;
    canvas.height = 0;
};

const paintBackground = (context: CanvasRenderingContext2D, width: number, height: number) => {
    context.fillStyle = PAGE_BACKGROUND;
    context.fillRect(0, 0, width, height);
};

const encodeJpeg = (canvas: HTMLCanvasElement, quality: number): Promise<RasterPage> => {
    const { width, height } = canvas;
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            image =>
                image ? resolve({ image, width, height }) : reject(new KycFileError('unreadable')),
            'image/jpeg',
            quality
        );
    });
};

const drawAsJpeg = async (
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
    { maxSide, quality }: RasterOptions
): Promise<RasterPage> => {
    const { width, height } = fitSize(sourceWidth, sourceHeight, maxSide);
    const { canvas, context } = createCanvas(width, height);
    try {
        paintBackground(context, width, height);
        context.imageSmoothingQuality = 'high';
        context.drawImage(source, 0, 0, width, height);
        return await encodeJpeg(canvas, quality);
    } finally {
        releaseCanvas(canvas);
    }
};

const loadImage = async (blob: Blob): Promise<HTMLImageElement> => {
    const url = URL.createObjectURL(blob);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw new KycFileError('unreadable');
        return image;
    } catch {
        throw new KycFileError('unreadable');
    } finally {
        URL.revokeObjectURL(url);
    }
};

const firstTagValue = (ifd: IFD, tag: string): number => {
    const value = ifd[tag];
    return Array.isArray(value) ? Number(value[0]) : NaN;
};

const isReducedImage = (ifd: IFD): boolean => firstTagValue(ifd, 't254') % 2 === 1;

const decodeTiff = async (file: Blob, options: RasterOptions): Promise<RasterPage[]> => {
    const utif = await loadUtif();
    const { buffer } = await readFileAsBytes(file);
    let directories: IFD[];
    try {
        directories = utif.decode(buffer as ArrayBuffer);
    } catch {
        throw new KycFileError('unreadable');
    }
    const pages = directories.filter(ifd => !isReducedImage(ifd));
    if (pages.length === 0) throw new KycFileError('unreadable');
    return runInSequence(pages, async ifd => {
        if (firstTagValue(ifd, 't256') * firstTagValue(ifd, 't257') > MAX_TIFF_PIXELS) {
            throw new KycFileError('oversized');
        }
        let rgba: Uint8Array;
        try {
            utif.decodeImage(buffer as ArrayBuffer, ifd);
            rgba = utif.toRGBA8(ifd);
        } catch {
            throw new KycFileError('unreadable');
        }
        const { width, height } = ifd;
        ifd.data = new Uint8Array(0);
        if (!width || !height || rgba.length < width * height * 4) {
            throw new KycFileError('unreadable');
        }
        const { canvas, context } = createCanvas(width, height);
        try {
            context.putImageData(
                new ImageData(
                    new Uint8ClampedArray(
                        rgba.buffer as ArrayBuffer,
                        rgba.byteOffset,
                        width * height * 4
                    ),
                    width,
                    height
                ),
                0,
                0
            );
            return await drawAsJpeg(canvas, width, height, options);
        } finally {
            releaseCanvas(canvas);
        }
    });
};

export const rasterizeImageFile = async (
    file: File,
    options: RasterOptions
): Promise<RasterPage[]> => {
    if (file.type === 'image/tiff') return decodeTiff(file, options);
    const image = await loadImage(file);
    return [await drawAsJpeg(image, image.naturalWidth, image.naturalHeight, options)];
};

export const shrinkRasterPage = async (
    page: RasterPage,
    options: RasterOptions
): Promise<RasterPage> => {
    const image = await loadImage(page.image);
    return drawAsJpeg(image, image.naturalWidth, image.naturalHeight, options);
};

const isPasswordError = (error: unknown): boolean =>
    (error as { name?: string } | null)?.name === 'PasswordException';

export const rasterizePdf = async (
    bytes: Uint8Array,
    options: RasterOptions
): Promise<RasterPage[]> => {
    const pdfjs = await import('pdfjs-dist');
    const port = new Worker(pdfWorkerUrl, { type: 'module' });
    const worker = pdfjs.PDFWorker.fromPort({ port });
    try {
        const pdf = await pdfjs
            .getDocument({ data: bytes.slice(), worker, isEvalSupported: false })
            .promise.catch((error: unknown) => {
                throw new KycFileError(isPasswordError(error) ? 'passwordProtected' : 'unreadable');
            });
        try {
            const pageNumbers = Array.from({ length: pdf.numPages }, (_, index) => index + 1);
            return await runInSequence(pageNumbers, async pageNumber => {
                const page = await pdf.getPage(pageNumber);
                try {
                    const base = page.getViewport({ scale: 1 });
                    const viewport = page.getViewport({
                        scale: options.maxSide / Math.max(base.width, base.height),
                    });
                    const { canvas, context } = createCanvas(
                        Math.ceil(viewport.width),
                        Math.ceil(viewport.height)
                    );
                    try {
                        paintBackground(context, canvas.width, canvas.height);
                        await page.render({ canvasContext: context, viewport }).promise;
                        return await encodeJpeg(canvas, options.quality);
                    } finally {
                        releaseCanvas(canvas);
                    }
                } finally {
                    page.cleanup();
                }
            });
        } catch (error) {
            throw error instanceof KycFileError ? error : new KycFileError('unreadable');
        } finally {
            await pdf.destroy();
        }
    } finally {
        worker.destroy();
        port.terminate();
    }
};
