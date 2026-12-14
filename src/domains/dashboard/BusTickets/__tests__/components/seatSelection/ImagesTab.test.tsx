import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ImagesTab from '../../../components/seatSelection/ImagesTab';

const originalFetch = globalThis.fetch;

const mockFetchJson = (data: unknown) => {
    const fetchMock = vi.fn().mockResolvedValue({ json: () => Promise.resolve(data) });
    globalThis.fetch = fetchMock as any;
    return fetchMock;
};

const placeholderTiles = (container: HTMLElement) => container.querySelectorAll('svg rect');

describe('ImagesTab', () => {
    afterEach(() => {
        globalThis.fetch = originalFetch;
    });

    it('shows the placeholder grid when there is no metadata url', () => {
        const fetchMock = vi.fn();
        globalThis.fetch = fetchMock as any;
        const { container } = render(<ImagesTab busImageCount="3" />);

        expect(placeholderTiles(container)).toHaveLength(5);
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('shows the placeholder grid when the image count is zero', () => {
        mockFetchJson([]);
        const { container } = render(<ImagesTab imagesMetadataUrl="https://meta" busImageCount="0" />);

        expect(placeholderTiles(container)).toHaveLength(5);
    });

    it('shows a spinner while loading and then the images (bus_image_metadatas shape)', async () => {
        let resolveJson: (v: unknown) => void = () => {};
        const jsonPromise = new Promise(r => { resolveJson = r; });
        globalThis.fetch = vi.fn().mockResolvedValue({ json: () => jsonPromise }) as any;
        const { container } = render(<ImagesTab imagesMetadataUrl="https://meta" busImageCount="2" />);

        expect(container.querySelector('.ant-spin')).toBeInTheDocument();

        await act(async () => {
            resolveJson({ bus_image_metadatas: [{ image_url: 'https://img/1.jpg' }, { url: 'https://img/2.jpg' }, {}] });
        });

        await waitFor(() => expect(screen.getByAltText('Bus view 1')).toHaveAttribute('src', 'https://img/1.jpg'));
        expect(screen.getByAltText('Bus view 2')).toHaveAttribute('src', 'https://img/2.jpg');
        expect(screen.queryByAltText('Bus view 3')).not.toBeInTheDocument();
        expect(screen.getByAltText('Bus view 1')).toHaveStyle({ height: '180px' });
        expect(screen.getByAltText('Bus view 2')).toHaveStyle({ height: '130px' });
        expect(container.querySelector('.ant-spin')).not.toBeInTheDocument();
    });

    it('supports a plain array of urls / objects', async () => {
        const fetchMock = mockFetchJson(['https://img/a.jpg', { image_url: 'https://img/b.jpg' }, 42]);
        render(<ImagesTab imagesMetadataUrl="https://meta" busImageCount="2" />);

        await waitFor(() => expect(screen.getAllByRole('img')).toHaveLength(2));
        expect(fetchMock).toHaveBeenCalledWith('https://meta');
        expect(screen.getByAltText('Bus view 2')).toHaveAttribute('src', 'https://img/b.jpg');
    });

    it('supports the images[] shape', async () => {
        mockFetchJson({ images: ['https://img/x.jpg', { url: 'https://img/y.jpg' }] });
        render(<ImagesTab imagesMetadataUrl="https://meta" busImageCount="2" />);

        await waitFor(() => expect(screen.getAllByRole('img')).toHaveLength(2));
        expect(screen.getByAltText('Bus view 1')).toHaveAttribute('src', 'https://img/x.jpg');
    });

    it('falls back to the placeholder when the response has no images', async () => {
        const fetchMock = mockFetchJson({ unexpected: true });
        const { container } = render(<ImagesTab imagesMetadataUrl="https://meta" busImageCount="2" />);

        await waitFor(() => expect(container.querySelector('.ant-spin')).not.toBeInTheDocument());
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(placeholderTiles(container)).toHaveLength(5);
    });

    it('falls back to the placeholder when the request fails', async () => {
        globalThis.fetch = vi.fn().mockRejectedValue(new Error('network')) as any;
        const { container } = render(<ImagesTab imagesMetadataUrl="https://meta" busImageCount="2" />);

        await waitFor(() => expect(container.querySelector('.ant-spin')).not.toBeInTheDocument());
        expect(placeholderTiles(container)).toHaveLength(5);
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
});
