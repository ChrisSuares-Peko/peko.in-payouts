import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import EngagementDocuments, { parseEngagementDocs } from '../../components/EngagementDocuments';

const { viewApplicationDocumentMock, state } = vi.hoisted(() => ({
    viewApplicationDocumentMock: vi.fn(),
    state: { reducer: { auth: { id: 7, role: 'corporate' } } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../api', () => ({
    viewApplicationDocument: viewApplicationDocumentMock,
}));

describe('parseEngagementDocs', () => {
    it('returns [] for null / undefined / empty input', () => {
        expect(parseEngagementDocs(null)).toEqual([]);
        expect(parseEngagementDocs(undefined)).toEqual([]);
        expect(parseEngagementDocs([])).toEqual([]);
    });

    it('maps string entries to an id with a positional label', () => {
        expect(parseEngagementDocs(['abc', 'def'])).toEqual([
            { id: 'abc', label: 'Document 1', uploadedAt: '' },
            { id: 'def', label: 'Document 2', uploadedAt: '' },
        ]);
    });

    it('reads id from doc_id → docs_id → id → u and label from document_type → doc_info → file_info', () => {
        const docs = parseEngagementDocs([
            { doc_id: 'd1', document_type: 'COI' },
            { docs_id: 'd2', doc_info: { document_type: 'PAN' } },
            { id: 3, file_info: { original_filename: 'tan.pdf' } },
            { u: 'd4' },
        ]);
        expect(docs).toEqual([
            { id: 'd1', label: 'COI', uploadedAt: '' },
            { id: 'd2', label: 'PAN', uploadedAt: '' },
            { id: '3', label: 'tan.pdf', uploadedAt: '' },
            { id: 'd4', label: 'Document 4', uploadedAt: '' },
        ]);
    });

    it('drops object entries without any id and non-object/non-string entries', () => {
        expect(parseEngagementDocs([{ document_type: 'COI' }, 42, null, true])).toEqual([]);
    });

    it('dedupes by label keeping the newest upload_time', () => {
        const docs = parseEngagementDocs([
            { doc_id: 'old', document_type: 'COI', upload_info: { upload_time: '2026-01-01 10:00:00' } },
            { doc_id: 'new', document_type: 'COI', upload_info: { upload_time: '2026-03-01 10:00:00' } },
            { doc_id: 'mid', document_type: 'COI', upload_info: { upload_time: '2026-02-01 10:00:00' } },
            { doc_id: 'pan', document_type: 'PAN', upload_info: { upload_time: '2026-01-01 10:00:00' } },
        ]);
        expect(docs).toEqual([
            { id: 'new', label: 'COI', uploadedAt: '2026-03-01 10:00:00' },
            { id: 'pan', label: 'PAN', uploadedAt: '2026-01-01 10:00:00' },
        ]);
    });
});

describe('EngagementDocuments', () => {
    const openSpy = vi.fn();

    beforeEach(() => {
        viewApplicationDocumentMock.mockReset();
        openSpy.mockReset();
        vi.stubGlobal('open', openSpy);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('renders nothing when there are no parsable documents', () => {
        const { container } = render(<EngagementDocuments applicationId="APP1" documents={[{}]} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders one row per deduped label', () => {
        render(
            <EngagementDocuments
                applicationId="APP1"
                documents={[
                    { doc_id: 'a', document_type: 'COI', upload_info: { upload_time: '1' } },
                    { doc_id: 'b', document_type: 'COI', upload_info: { upload_time: '2' } },
                    { doc_id: 'c', document_type: 'PAN' },
                ]}
            />
        );
        expect(screen.getByText('COI')).toBeInTheDocument();
        expect(screen.getByText('PAN')).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /view/i })).toHaveLength(2);
    });

    it('exchanges the doc id for a signed URL and opens it in a new tab', async () => {
        viewApplicationDocumentMock.mockResolvedValue({ docId: 'b', signedUrl: 'https://signed/x' });
        render(
            <EngagementDocuments
                applicationId="APP1"
                documents={[
                    { doc_id: 'a', document_type: 'COI', upload_info: { upload_time: '1' } },
                    { doc_id: 'b', document_type: 'COI', upload_info: { upload_time: '2' } },
                ]}
            />
        );
        fireEvent.click(screen.getByRole('button', { name: /view/i }));
        await waitFor(() =>
            expect(viewApplicationDocumentMock).toHaveBeenCalledWith({
                userId: 7,
                userType: 'corporate',
                applicationId: 'APP1',
                docId: 'b',
            })
        );
        await waitFor(() => expect(openSpy).toHaveBeenCalledWith('https://signed/x', '_blank', 'noopener'));
    });

    it('does not open a window when the API fails or returns no signedUrl', async () => {
        viewApplicationDocumentMock.mockResolvedValueOnce(false).mockResolvedValueOnce({ docId: 'a' });
        render(<EngagementDocuments applicationId="APP1" documents={['a']} />);
        const btn = screen.getByRole('button', { name: /view/i });
        fireEvent.click(btn);
        await waitFor(() => expect(viewApplicationDocumentMock).toHaveBeenCalledTimes(1));
        fireEvent.click(btn);
        await waitFor(() => expect(viewApplicationDocumentMock).toHaveBeenCalledTimes(2));
        expect(openSpy).not.toHaveBeenCalled();
    });
});
