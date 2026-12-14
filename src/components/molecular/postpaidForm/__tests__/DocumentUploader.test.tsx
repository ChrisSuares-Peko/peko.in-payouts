import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import DocumentUploader, { checkFile } from '../DocumentUploader';
import { ReviewSummaryBody } from '../ReviewSummary';
import { FormDefinition, FormDocumentDefinition, UploadRules } from '../types';

const uploadRules: UploadRules = { accept: ['.pdf', '.jpg'], maxSizeMb: 1 };
const slot: FormDocumentDefinition = {
    documentType: 'pan',
    step: 'documents',
    label: 'Company PAN',
    required: true,
};

const onUpload = vi.fn();
const onRemove = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    onUpload.mockResolvedValue(undefined);
});

describe('checkFile', () => {
    it('accepts an allowed type within the size limit', () => {
        expect(checkFile({ name: 'pan.PDF', size: 1000 }, uploadRules)).toBeNull();
    });

    it('rejects a wrong type, an oversized file and an empty file', () => {
        expect(checkFile({ name: 'pan.exe', size: 10 }, uploadRules)).toMatch(/not allowed/);
        expect(checkFile({ name: 'pan.pdf', size: 1024 * 1024 + 1 }, uploadRules)).toMatch(
            /larger than 1 MB/
        );
        expect(checkFile({ name: 'pan.pdf', size: 0 }, uploadRules)).toMatch(/empty/);
    });
});

describe('DocumentUploader', () => {
    it('lists the files with their status and reason, and removes one', () => {
        render(
            <DocumentUploader
                document={slot}
                uploadRules={uploadRules}
                uploaded={[
                    {
                        id: '1',
                        originalName: 'pan.pdf',
                        status: 'rejected',
                        rejectReason: 'Blurry scan',
                    },
                    { id: '2', originalName: 'pan-2.pdf', status: 'verified' },
                ]}
                onUpload={onUpload}
                onRemove={onRemove}
            />
        );

        expect(screen.getByText('pan.pdf')).toBeInTheDocument();
        expect(screen.getByText('Needs attention')).toBeInTheDocument();
        expect(screen.getByText('Blurry scan')).toBeInTheDocument();
        expect(screen.getByText('Verified')).toBeInTheDocument();
        expect(screen.getByText('Replace')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Remove pan.pdf'));
        expect(onRemove).toHaveBeenCalledWith(slot, expect.objectContaining({ id: '1' }));
    });

    it('reads a picked file as base64 and hands it over', async () => {
        const { container } = render(
            <DocumentUploader
                document={slot}
                uploadRules={uploadRules}
                uploaded={[]}
                onUpload={onUpload}
            />
        );
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;
        const file = new File(['hello'], 'pan.pdf', { type: 'application/pdf' });

        fireEvent.change(input, { target: { files: [file] } });

        await waitFor(() =>
            expect(onUpload).toHaveBeenCalledWith(slot, {
                base64: 'aGVsbG8=',
                format: 'pdf',
                name: 'pan.pdf',
            })
        );
        expect(screen.getByText('Upload')).toBeInTheDocument();
    });

    it('explains a refused file instead of uploading it', async () => {
        const { container } = render(
            <DocumentUploader
                document={slot}
                uploadRules={uploadRules}
                uploaded={[]}
                onUpload={onUpload}
            />
        );
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;

        fireEvent.change(input, { target: { files: [new File(['x'], 'pan.exe')] } });

        expect(await screen.findByText(/not allowed/)).toBeInTheDocument();
        expect(onUpload).not.toHaveBeenCalled();
    });
});

describe('ReviewSummaryBody', () => {
    const definition: FormDefinition = {
        fields: [
            {
                key: 'companyName',
                section: 'company',
                type: 'text',
                label: 'Company name',
                required: true,
            },
        ],
        requiredDocuments: [slot],
        layout: {
            sections: [{ key: 'company', step: 'business', title: 'Company' }],
            reviewGroups: [],
            uploadRules,
        },
    };

    it('renders answers and uploaded file names without a Formik context', () => {
        render(
            <ReviewSummaryBody
                definition={definition}
                values={{ companyName: 'Acme' }}
                documents={{ pan: [{ id: '1', originalName: 'pan.pdf', status: 'uploaded' }] }}
                sectionExtra={key => <span>edit {key}</span>}
            />
        );

        expect(screen.getByText('Acme')).toBeInTheDocument();
        expect(screen.getByText('pan.pdf')).toBeInTheDocument();
        expect(screen.getByText('edit company')).toBeInTheDocument();
        expect(screen.getByText('edit documents')).toBeInTheDocument();
    });
});
