import { ReactNode } from 'react';

import { act, renderHook } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DocumentUploadContext, UploadDocFn } from '../../context/documentUpload';
import { useDocAutoUpload } from '../../hooks/useDocAutoUpload';

const { dispatchMock } = vi.hoisted(() => ({ dispatchMock: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => dispatchMock,
}));

const FIELD = 'documents.service.utilityBill';
const FILE = { name: 'bill.pdf', base64: 'AAA' };

const setup = (uploadDoc: UploadDocFn | null) => {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <Formik initialValues={{ documents: { service: { utilityBill: '' } } }} onSubmit={() => undefined}>
            <DocumentUploadContext.Provider value={uploadDoc}>{children}</DocumentUploadContext.Provider>
        </Formik>
    );
    return renderHook(
        () => {
            const hook = useDocAutoUpload(FIELD);
            const { values } = useFormikContext<any>();
            return { ...hook, value: values.documents.service.utilityBill };
        },
        { wrapper }
    );
};

describe('useDocAutoUpload', () => {
    beforeEach(() => dispatchMock.mockReset());

    it('just stores the file when no upload context is provided', async () => {
        const { result } = setup(null);

        await act(() => result.current.upload(FILE));

        expect(result.current.value).toEqual(FILE);
        expect(result.current.status).toBe('idle');
    });

    it('uploads on pick and keeps only the filename on success', async () => {
        const uploadDoc = vi.fn().mockResolvedValue({ ok: true });
        const { result } = setup(uploadDoc);

        await act(() => result.current.upload(FILE));

        expect(uploadDoc).toHaveBeenCalledWith(FIELD, FILE);
        expect(result.current.value).toBe('bill.pdf');
        expect(result.current.status).toBe('done');
        expect(result.current.error).toBeNull();
    });

    it('shows "uploading" while the vendor call is in flight', async () => {
        let resolve!: (v: { ok: boolean }) => void;
        const uploadDoc = vi.fn().mockReturnValue(new Promise(r => {
            resolve = r;
        }));
        const { result } = setup(uploadDoc);

        let pending!: Promise<void>;
        act(() => {
            pending = result.current.upload(FILE);
        });
        expect(result.current.status).toBe('uploading');

        await act(async () => {
            resolve({ ok: true });
            await pending;
        });
        expect(result.current.status).toBe('done');
    });

    it('keeps the bytes for the batch upload when skipped (no application yet)', async () => {
        const { result } = setup(vi.fn().mockResolvedValue({ ok: false, skipped: true }));

        await act(() => result.current.upload(FILE));

        expect(result.current.value).toEqual(FILE);
        expect(result.current.status).toBe('idle');
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('clears a rejected file, keeps the reason inline and toasts it', async () => {
        const { result } = setup(vi.fn().mockResolvedValue({ ok: false, error: 'Document is blurry' }));

        await act(() => result.current.upload(FILE));

        expect(result.current.value).toBe('');
        expect(result.current.status).toBe('error');
        expect(result.current.error).toBe('Document is blurry');
        expect(dispatchMock).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({ description: 'Document is blurry', variant: 'error' }),
            })
        );
    });

    it('falls back to "Upload failed" when the rejection has no reason', async () => {
        const { result } = setup(vi.fn().mockResolvedValue({ ok: false }));

        await act(() => result.current.upload(FILE));

        expect(result.current.error).toBe('Upload failed');
    });

    it('clears a previous error on the next pick', async () => {
        const uploadDoc = vi
            .fn()
            .mockResolvedValueOnce({ ok: false, error: 'Bad' })
            .mockResolvedValueOnce({ ok: true });
        const { result } = setup(uploadDoc);

        await act(() => result.current.upload(FILE));
        expect(result.current.error).toBe('Bad');

        await act(() => result.current.upload(FILE));
        expect(result.current.error).toBeNull();
        expect(result.current.status).toBe('done');
    });
});
