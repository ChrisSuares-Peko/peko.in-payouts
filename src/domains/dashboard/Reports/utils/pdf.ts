// PDF files start with the "%PDF" signature; reject anything else so a
// placeholder/corrupt buffer is never saved to disk as a .pdf.
export const isPdf = (bytes: Uint8Array) =>
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46;
