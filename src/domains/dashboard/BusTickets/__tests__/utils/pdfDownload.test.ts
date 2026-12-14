import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { triggerPdfDownload } from '../../utils/pdfDownload';

describe('triggerPdfDownload', () => {
    let createdBlobs: Blob[];
    let clickedAnchors: HTMLAnchorElement[];
    const createObjectURL = vi.fn();
    const revokeObjectURL = vi.fn();

    beforeEach(() => {
        createdBlobs = [];
        clickedAnchors = [];
        createObjectURL.mockImplementation((blob: Blob) => {
            createdBlobs.push(blob);
            return 'blob:mock-url';
        });
        // jsdom doesn't implement these.
        URL.createObjectURL = createObjectURL;
        URL.revokeObjectURL = revokeObjectURL;
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(this: HTMLAnchorElement) {
            clickedAnchors.push(this);
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        createObjectURL.mockReset();
        revokeObjectURL.mockReset();
    });

    // jsdom's Blob has no arrayBuffer(); read it through FileReader instead.
    const blobBytes = () =>
        new Promise<Uint8Array>(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
            reader.readAsArrayBuffer(createdBlobs[0]);
        });

    it('decodes a base64 string into the PDF bytes', async () => {
        triggerPdfDownload(btoa('%PDF'), 'ticket');

        expect(Array.from(await blobBytes())).toEqual([0x25, 0x50, 0x44, 0x46]);
        expect(createdBlobs[0].type).toBe('application/pdf');
    });

    it('accepts a Node Buffer JSON shape ({ type: "Buffer", data })', async () => {
        triggerPdfDownload({ type: 'Buffer', data: [1, 2, 3] }, 'ticket');

        expect(Array.from(await blobBytes())).toEqual([1, 2, 3]);
    });

    it('accepts an index-keyed byte object', async () => {
        triggerPdfDownload({ 0: 9, 1: 8, 2: 7 }, 'ticket');

        expect(Array.from(await blobBytes())).toEqual([9, 8, 7]);
    });

    it('clicks a download link with a .pdf name, then revokes the object URL', () => {
        triggerPdfDownload(btoa('x'), 'TIN123');

        expect(clickedAnchors).toHaveLength(1);
        expect(clickedAnchors[0].download).toBe('TIN123.pdf');
        expect(clickedAnchors[0].href).toBe('blob:mock-url');
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('does not double the .pdf extension', () => {
        triggerPdfDownload(btoa('x'), 'ticket.pdf');

        expect(clickedAnchors[0].download).toBe('ticket.pdf');
    });
});
