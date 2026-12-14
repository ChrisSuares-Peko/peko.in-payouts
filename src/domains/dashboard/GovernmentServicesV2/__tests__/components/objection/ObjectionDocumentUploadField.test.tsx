import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ObjectionDocumentUploadField from '../../../components/objection/ObjectionDocumentUploadField';

const onFileSelect = vi.fn();
const onRemove = vi.fn();

const renderField = (props: Partial<Parameters<typeof ObjectionDocumentUploadField>[0]> = {}) =>
    render(<ObjectionDocumentUploadField label="Notice Copy" onFileSelect={onFileSelect} onRemove={onRemove} {...props} />);

const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;

const makeFile = (bytes: number, name = 'notice.pdf') => {
    const file = new File(['x'], name, { type: 'application/pdf' });
    Object.defineProperty(file, 'size', { value: bytes });
    return file;
};

describe('ObjectionDocumentUploadField', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the label, the upload placeholder and Browse File', () => {
        renderField();

        expect(screen.getByText('Notice Copy')).toBeInTheDocument();
        expect(screen.getByText('Upload File')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Browse File' })).toBeInTheDocument();
    });

    it('marks the field as required', () => {
        renderField({ required: true });

        expect(screen.getByText('*')).toBeInTheDocument();
    });

    it('accepts only pdf and image files', () => {
        renderField();

        expect(fileInput()).toHaveAttribute('accept', '.pdf,.jpg,.jpeg,.png');
    });

    it('opens the file picker when Browse File is clicked', () => {
        renderField();
        const clickSpy = vi.spyOn(fileInput(), 'click');

        fireEvent.click(screen.getByRole('button', { name: 'Browse File' }));

        expect(clickSpy).toHaveBeenCalled();
    });

    it('passes a selected file to onFileSelect', () => {
        renderField();
        const file = makeFile(1024);

        fireEvent.change(fileInput(), { target: { files: [file] } });

        expect(onFileSelect).toHaveBeenCalledWith(file);
    });

    it('ignores files larger than 10MB', () => {
        renderField();

        fireEvent.change(fileInput(), { target: { files: [makeFile(10 * 1024 * 1024 + 1)] } });

        expect(onFileSelect).not.toHaveBeenCalled();
    });

    it('accepts a file of exactly 10MB', () => {
        renderField();
        const file = makeFile(10 * 1024 * 1024);

        fireEvent.change(fileInput(), { target: { files: [file] } });

        expect(onFileSelect).toHaveBeenCalledWith(file);
    });

    it('does nothing when the picker is closed without a file', () => {
        renderField();

        fireEvent.change(fileInput(), { target: { files: [] } });

        expect(onFileSelect).not.toHaveBeenCalled();
    });

    it('shows the uploading state', () => {
        renderField({ isUploading: true });

        expect(screen.getByText('Uploading…')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Browse File/ })).toBeDisabled();
    });

    it('shows the uploaded file name and removes it on close', () => {
        renderField({ fileName: 'notice.pdf' });

        expect(screen.getByText('notice.pdf')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Browse File' })).not.toBeInTheDocument();

        fireEvent.click(document.querySelector('.anticon-close-circle')!);

        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it('shows the error message', () => {
        renderField({ error: 'Please upload the notice copy' });

        expect(screen.getByText('Please upload the notice copy')).toBeInTheDocument();
    });
});
