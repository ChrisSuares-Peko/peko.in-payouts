import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import UploadBusinessPanModal from '../../../components/details/UploadBusinessPanModal';

const { state, uploadMock } = vi.hoisted(() => ({
    state: { current: { reducer: { auth: { id: 7, role: 'corporate' } } } as any },
    uploadMock: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../api', () => ({
    uploadBusinessPanApi: (...a: any[]) => uploadMock(...a),
}));

const makeFile = (name: string, type: string, size = 1024) => {
    const f = new File(['x'], name, { type });
    Object.defineProperty(f, 'size', { value: size });
    return f;
};

const addFile = async (file: File) => {
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
};

describe('UploadBusinessPanModal', () => {
    const onCancel = vi.fn();
    const onContinue = vi.fn();

    const renderIt = (open = true) =>
        render(<UploadBusinessPanModal open={open} onCancel={onCancel} onContinue={onContinue} />);

    beforeEach(() => {
        uploadMock.mockResolvedValue('https://cdn/pan.pdf');
    });
    afterEach(() => vi.clearAllMocks());

    it('renders nothing when closed', () => {
        renderIt(false);
        expect(screen.queryByText('Upload Business PAN')).not.toBeInTheDocument();
    });

    it('continuing without a file proceeds with a null PAN url and no upload', async () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Continue to Pay' }));
        await waitFor(() => expect(onContinue).toHaveBeenCalledWith(null));
        expect(uploadMock).not.toHaveBeenCalled();
    });

    it('uploads the chosen file with user context and forwards the returned url', async () => {
        renderIt();
        const file = makeFile('pan.pdf', 'application/pdf');
        await addFile(file);
        await screen.findByText('pan.pdf');
        fireEvent.click(screen.getByRole('button', { name: 'Continue to Pay' }));
        await waitFor(() => expect(onContinue).toHaveBeenCalledWith('https://cdn/pan.pdf'));
        expect(uploadMock).toHaveBeenCalledTimes(1);
        const arg = uploadMock.mock.calls[0][0];
        expect(arg.userType).toBe('corporate');
        expect(arg.userId).toBe(7);
        expect(arg.file.name).toBe('pan.pdf');
    });

    it('keeps only the most recently selected file', async () => {
        renderIt();
        await addFile(makeFile('first.png', 'image/png'));
        await screen.findByText('first.png');
        await addFile(makeFile('second.jpg', 'image/jpeg'));
        await screen.findByText('second.jpg');
        expect(screen.queryByText('first.png')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Continue to Pay' }));
        await waitFor(() => expect(uploadMock).toHaveBeenCalledTimes(1));
        expect(uploadMock.mock.calls[0][0].file.name).toBe('second.jpg');
    });

    it('disables Cancel while the upload is in flight', async () => {
        let resolveUpload: (v: string) => void = () => {};
        uploadMock.mockImplementation(
            () =>
                new Promise<string>(r => {
                    resolveUpload = r;
                })
        );
        renderIt();
        await addFile(makeFile('pan.pdf', 'application/pdf'));
        await screen.findByText('pan.pdf');
        fireEvent.click(screen.getByRole('button', { name: 'Continue to Pay' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled());
        expect(onContinue).not.toHaveBeenCalled();
        resolveUpload('u');
        await waitFor(() => expect(onContinue).toHaveBeenCalledWith('u'));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).not.toBeDisabled());
    });

    it('a failed upload forwards null (payment proceeds without a PAN url)', async () => {
        uploadMock.mockResolvedValue(null);
        renderIt();
        await addFile(makeFile('pan.pdf', 'application/pdf'));
        await screen.findByText('pan.pdf');
        fireEvent.click(screen.getByRole('button', { name: 'Continue to Pay' }));
        await waitFor(() => expect(onContinue).toHaveBeenCalledWith(null));
    });

    it('Cancel and the close icon both call onCancel', () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        fireEvent.click(screen.getByRole('img', { name: 'close-circle' }).closest('button')!);
        expect(onCancel).toHaveBeenCalledTimes(2);
        expect(onContinue).not.toHaveBeenCalled();
    });

    it('rejects a file larger than the advertised 5 MB limit', async () => {
        renderIt();
        expect(screen.getByText('PDF, JPG, PNG · max 5 MB')).toBeInTheDocument();
        await addFile(makeFile('huge.pdf', 'application/pdf', 6 * 1024 * 1024));
        await new Promise(r => setTimeout(r, 50));
        fireEvent.click(screen.getByRole('button', { name: 'Continue to Pay' }));
        await waitFor(() => expect(onContinue).toHaveBeenCalled());
        expect(uploadMock).not.toHaveBeenCalled();
    });
});
