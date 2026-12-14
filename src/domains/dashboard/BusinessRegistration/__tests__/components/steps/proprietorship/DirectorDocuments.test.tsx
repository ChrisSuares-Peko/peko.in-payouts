import { ReactNode } from 'react';

import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import DirectorDocuments from '../../../../components/steps/proprietorship/DirectorDocuments';
import { DocumentUploadContext, UploadDocFn } from '../../../../context/documentUpload';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const { dispatchMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

const uploadDoc = vi.fn<UploadDocFn>();

const withUpload = (ui: ReactNode) => (
    <DocumentUploadContext.Provider value={uploadDoc}>{ui}</DocumentUploadContext.Provider>
);

const photoInputs = () =>
    Array.from(document.querySelectorAll<HTMLInputElement>('input[type="file"][accept="image/jpeg"]'));

const pick = (file: File, index = 0) =>
    fireEvent.change(photoInputs()[index], { target: { files: [file] } });

const jpeg = (size: number, name = 'photo.jpg', type = 'image/jpeg') =>
    new File([new Uint8Array(size)], name, { type });

const single = { entityType: EntityType.OPC, director: { nationality: 'indian' }, documents: {} };

describe('DirectorDocuments — passport photo', () => {
    beforeEach(() => {
        uploadDoc.mockReset();
        dispatchMock.mockClear();
    });

    it('rejects a non-JPEG photo with an inline error and does not upload', async () => {
        const { values } = renderWithFormik(withUpload(<DirectorDocuments />), single);
        pick(new File(['x'], 'photo.png', { type: 'image/png' }));
        expect(await screen.findByText('Photo must be a JPEG image')).toBeInTheDocument();
        expect(uploadDoc).not.toHaveBeenCalled();
        expect(values().documents.director).toBeUndefined();
    });

    it('rejects a JPEG over 100 KB', async () => {
        renderWithFormik(withUpload(<DirectorDocuments />), single);
        pick(jpeg(100 * 1024 + 1));
        expect(await screen.findByText('Photo must be under 100 KB')).toBeInTheDocument();
        expect(uploadDoc).not.toHaveBeenCalled();
    });

    it('accepts a JPEG of exactly 100 KB and keeps just the filename once uploaded', async () => {
        uploadDoc.mockResolvedValue({ ok: true });
        const { values } = renderWithFormik(withUpload(<DirectorDocuments />), single);
        pick(jpeg(100 * 1024));
        await waitFor(() => expect(values().documents.director.photo).toBe('photo.jpg'));
        expect(uploadDoc).toHaveBeenCalledWith(
            'documents.director.photo',
            expect.objectContaining({ name: 'photo.jpg', base64: expect.any(String) })
        );
    });

    it('accepts a .jpeg file by extension when the browser gives no MIME type', async () => {
        uploadDoc.mockResolvedValue({ ok: true });
        const { values } = renderWithFormik(withUpload(<DirectorDocuments />), single);
        pick(new File(['abc'], 'ME.JPEG', { type: '' }));
        await waitFor(() => expect(values().documents.director.photo).toBe('ME.JPEG'));
        expect(uploadDoc).toHaveBeenCalledWith('documents.director.photo', { name: 'ME.JPEG', base64: 'YWJj' });
    });

    it('clears the photo and toasts the vendor error when the upload is rejected', async () => {
        uploadDoc.mockResolvedValue({ ok: false, error: 'Face not detected' });
        const { values } = renderWithFormik(withUpload(<DirectorDocuments />), single);
        pick(jpeg(10));
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({ variant: 'error', description: 'Face not detected' }),
                })
            )
        );
        expect(values().documents.director.photo).toBe('');
    });

    it('keeps the picked bytes for the batch upload when no application exists yet (skipped)', async () => {
        uploadDoc.mockResolvedValue({ ok: false, skipped: true });
        const { values } = renderWithFormik(withUpload(<DirectorDocuments />), single);
        pick(new File(['abc'], 'p.jpg', { type: 'image/jpeg' }));
        await waitFor(() => expect(uploadDoc).toHaveBeenCalled());
        expect(values().documents.director.photo).toEqual({ name: 'p.jpg', base64: 'YWJj' });
        expect(dispatchMock).not.toHaveBeenCalled();
    });
});

describe('DirectorDocuments — per-person cards', () => {
    it('Private Limited: one named card per promoter, photo uploads tied to that index', async () => {
        uploadDoc.mockReset();
        uploadDoc.mockResolvedValue({ ok: true });
        const { values } = renderWithFormik(withUpload(<DirectorDocuments />), {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [
                { firstName: 'Asha', lastName: 'Nair', nationality: 'indian' },
                { fullName: 'Ravi Kumar', nationality: 'indian' },
            ],
            documents: {},
        });
        expect(screen.getByText('— Asha Nair')).toBeInTheDocument();
        expect(screen.getByText('— Ravi Kumar')).toBeInTheDocument();
        expect(photoInputs()).toHaveLength(2);

        pick(jpeg(10, 'ravi.jpg'), 1);
        await waitFor(() => expect(values().documents.directors[1].photo).toBe('ravi.jpg'));
        expect(uploadDoc).toHaveBeenCalledWith('documents.directors.1.photo', expect.anything());
    });

    it('LLP / Partnership partners do not submit a passport photo', () => {
        const { unmount } = renderWithFormik(withUpload(<DirectorDocuments />), {
            entityType: EntityType.LLP,
            directors: [{ firstName: 'A' }, { firstName: 'B' }],
        });
        expect(screen.getAllByText('Designated Partner')).toHaveLength(2);
        expect(photoInputs()).toHaveLength(0);
        unmount();
        renderWithFormik(withUpload(<DirectorDocuments />), {
            entityType: EntityType.PARTNERSHIP,
            partners: [{ firstName: 'P' }],
        });
        expect(photoInputs()).toHaveLength(0);
    });

    it('labels the single person block "Proprietor" for proprietorship', () => {
        renderWithFormik(withUpload(<DirectorDocuments />), {
            entityType: EntityType.PROPRIETORSHIP,
            director: {},
        });
        expect(screen.getByText('Proprietor')).toBeInTheDocument();
        expect(photoInputs()).toHaveLength(1);
    });
});
