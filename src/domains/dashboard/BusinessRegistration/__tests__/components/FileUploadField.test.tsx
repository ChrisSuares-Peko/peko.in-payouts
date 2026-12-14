import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Formik } from 'formik';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import FileUploadField from '../../components/FileUploadField';

const { dispatchMock, uploadMock, setStatusMock, hookState } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    uploadMock: vi.fn(),
    setStatusMock: vi.fn(),
    hookState: { status: 'idle' as string, error: null as string | null },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel({ reducer: { auth: { id: 1, role: 'corporate' } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../hooks/useDocAutoUpload', () => ({
    useDocAutoUpload: () => ({
        status: hookState.status,
        error: hookState.error,
        upload: uploadMock,
        setStatus: setStatusMock,
    }),
}));

const renderField = (initial: unknown = '') => {
    let latest: Record<string, unknown> = {};
    const utils = render(
        <Formik initialValues={{ documents: { pan: initial } }} onSubmit={() => undefined}>
            {({ values }) => {
                latest = values;
                return <FileUploadField name="documents.pan" label="PAN card" required />;
            }}
        </Formik>
    );
    const input = utils.container.querySelector('input[type="file"]') as HTMLInputElement;
    return { ...utils, input, getValues: () => latest };
};

describe('FileUploadField', () => {
    beforeEach(() => {
        dispatchMock.mockReset();
        uploadMock.mockReset().mockResolvedValue(undefined);
        setStatusMock.mockReset();
        hookState.status = 'idle';
        hookState.error = null;
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('rejects files over 10 MB with an error toast and never uploads', async () => {
        const { input } = renderField();
        const big = new File(['x'], 'big.pdf', { type: 'application/pdf' });
        Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 });
        fireEvent.change(input, { target: { files: [big] } });

        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'File must be 10 MB or smaller', variant: 'error' })
            )
        );
        expect(uploadMock).not.toHaveBeenCalled();
    });

    it('accepts a file of exactly 10 MB', async () => {
        const { input } = renderField();
        const file = new File(['hello'], 'edge.pdf', { type: 'application/pdf' });
        Object.defineProperty(file, 'size', { value: 10 * 1024 * 1024 });
        fireEvent.change(input, { target: { files: [file] } });
        await waitFor(() => expect(uploadMock).toHaveBeenCalledTimes(1));
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('reads the file as base64 (data-URL prefix stripped) and uploads it', async () => {
        const { input } = renderField();
        const file = new File(['hello'], 'pan.pdf', { type: 'application/pdf' });
        fireEvent.change(input, { target: { files: [file] } });

        await waitFor(() =>
            expect(uploadMock).toHaveBeenCalledWith({ name: 'pan.pdf', base64: btoa('hello') })
        );
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('ignores a change event with no file', async () => {
        const { input } = renderField();
        fireEvent.change(input, { target: { files: [] } });
        await new Promise(r => setTimeout(r, 0));
        expect(uploadMock).not.toHaveBeenCalled();
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('shows a "could not read" toast when FileReader fails', async () => {
        class FailingReader {
            onload: (() => void) | null = null;

            onerror: (() => void) | null = null;

            error = new Error('boom');

            result = null;

            readAsDataURL() {
                setTimeout(() => this.onerror?.(), 0);
            }
        }
        vi.stubGlobal('FileReader', FailingReader);
        const { input } = renderField();
        fireEvent.change(input, { target: { files: [new File(['x'], 'a.pdf')] } });

        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Could not read the selected file', variant: 'error' })
            )
        );
        expect(uploadMock).not.toHaveBeenCalled();
    });

    it('shows a "could not read" toast when the upload itself throws', async () => {
        uploadMock.mockRejectedValue(new Error('network'));
        const { input } = renderField();
        fireEvent.change(input, { target: { files: [new File(['x'], 'a.pdf')] } });
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Could not read the selected file', variant: 'error' })
            )
        );
    });

    it('treats a filename string value as already uploaded and clears it on remove', async () => {
        const { container, getValues } = renderField('pan.pdf');
        expect(screen.getByText('pan.pdf')).toBeInTheDocument();
        expect(container.querySelector('.anticon-check-circle')).toBeInTheDocument();

        fireEvent.click(container.querySelector('.anticon-close-circle') as Element);
        await waitFor(() =>
            expect((getValues().documents as Record<string, unknown>).pan).toBe('')
        );
        expect(setStatusMock).toHaveBeenCalledWith('idle');
        expect(screen.getByRole('button', { name: /browse file/i })).toBeInTheDocument();
    });

    it('does not show the uploaded tick for a pending {name, base64} value', () => {
        const { container } = renderField({ name: 'local.pdf', base64: 'abc' });
        expect(screen.getByText('local.pdf')).toBeInTheDocument();
        expect(container.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
    });

    it('hides the remove control and shows progress while uploading', () => {
        hookState.status = 'uploading';
        const { container } = renderField({ name: 'local.pdf', base64: 'abc' });
        expect(screen.getByText('Uploading…')).toBeInTheDocument();
        expect(container.querySelector('.anticon-close-circle')).not.toBeInTheDocument();
    });

    it('surfaces the upload error inline when status is error', () => {
        hookState.status = 'error';
        hookState.error = 'A document was not accepted';
        renderField();
        expect(screen.getByText('A document was not accepted')).toHaveAttribute('data-form-error', 'true');
    });
});
