import { render, waitFor } from '@testing-library/react';
import { getDocument } from 'pdfjs-dist';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import PDFAllPages from '../../../components/invoiceDetails/PDFAllPages';

beforeAll(() => {
    // The component calls `new ResizeObserver(...)`, so the stub must be constructible
    global.ResizeObserver = class {
        observe = vi.fn();

        unobserve = vi.fn();

        disconnect = vi.fn();
    } as unknown as typeof ResizeObserver;
});

vi.mock('pdfjs-dist', () => ({
    getDocument: vi.fn(() => ({
        promise: Promise.resolve({
            numPages: 0,
            getPage: vi.fn(),
        }),
    })),
    GlobalWorkerOptions: { workerSrc: '' },
}));

describe('PDFAllPages', () => {
    it('renders the container and a loading spinner initially', () => {
        const { container } = render(
            <PDFAllPages fileUrl="" onPageCountChange={vi.fn()} onPageChange={vi.fn()} />
        );
        expect(container.querySelector('.ant-spin')).toBeTruthy();
    });

    it('loads the document and reports the page count when a file url is given', async () => {
        const onPageCountChange = vi.fn();
        render(
            <PDFAllPages
                fileUrl="blob:invoice"
                onPageCountChange={onPageCountChange}
                onPageChange={vi.fn()}
            />
        );

        await waitFor(() => expect(onPageCountChange).toHaveBeenCalledWith(0));
        expect(getDocument).toHaveBeenCalledWith('blob:invoice');
    });
});
