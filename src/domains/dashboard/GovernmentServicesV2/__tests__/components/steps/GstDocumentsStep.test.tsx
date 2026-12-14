import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import GstDocumentsStep from '../../../components/steps/GstDocumentsStep';
import { GstApplicationValues } from '../../../types';
import { EMPTY_GST_VALUES, GST_DOCUMENT_TYPES, GstDocumentKey } from '../../../utils/gstForm';

vi.setConfig({ testTimeout: 30000 });

const NOT_UPLOADING = GST_DOCUMENT_TYPES.reduce(
    (acc, { key }) => ({ ...acc, [key]: false }),
    {} as Record<GstDocumentKey, boolean>
);

const fileHandler = vi.fn(() => false);
const onFileSelect = vi.fn(() => fileHandler);
const onRemove = vi.fn();

interface RenderOptions {
    values?: Partial<GstApplicationValues>;
    isUploadingDocument?: Record<GstDocumentKey, boolean>;
    errors?: Record<string, string>;
    touched?: Record<string, boolean>;
}

const renderStep = ({ values = {}, isUploadingDocument = NOT_UPLOADING, errors, touched }: RenderOptions = {}) =>
    render(
        <Formik
            initialValues={{ ...EMPTY_GST_VALUES, ...values }}
            initialErrors={errors}
            initialTouched={touched}
            onSubmit={vi.fn()}
        >
            {(formik) => (
                <GstDocumentsStep
                    values={formik.values}
                    isUploadingDocument={isUploadingDocument}
                    onFileSelect={onFileSelect}
                    onRemove={onRemove}
                />
            )}
        </Formik>
    );

const cardFor = (label: string) => screen.getByText(label).parentElement as HTMLElement;

describe('GstDocumentsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the heading and one upload card per document type', () => {
        renderStep();

        expect(screen.getByRole('heading', { name: 'Documents' })).toBeInTheDocument();
        expect(screen.getByText('Upload at least one supporting document for your business')).toBeInTheDocument();
        GST_DOCUMENT_TYPES.forEach(({ label }) => expect(screen.getByText(label)).toBeInTheDocument());
        expect(screen.getAllByRole('button', { name: 'Browse File' })).toHaveLength(GST_DOCUMENT_TYPES.length);
    });

    it('forwards a picked file to onFileSelect with the key and vendor doc type', () => {
        renderStep();
        const file = new File(['x'], 'lease.pdf', { type: 'application/pdf' });

        const input = cardFor('Lease - Rent Agreement').querySelector('input[type="file"]') as HTMLInputElement;
        fireEvent.change(input, { target: { files: [file] } });

        expect(onFileSelect).toHaveBeenCalledWith('leaseRentAgreement', 'Lease - Rent Agreement');
        expect(fileHandler).toHaveBeenCalledWith(file);
    });

    it('shows the uploaded file name and removes it', () => {
        renderStep({ values: { documents: { telephoneBill: { docUrl: 'https://x/t.pdf', fileName: 'phone.pdf' } } } });

        expect(screen.getByText('phone.pdf')).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Browse File' })).toHaveLength(GST_DOCUMENT_TYPES.length - 1);

        fireEvent.click(cardFor('Telephone Bill').querySelector('.anticon-close-circle') as HTMLElement);
        expect(onRemove).toHaveBeenCalledWith('telephoneBill');
    });

    it('shows the uploading state for the document being uploaded', () => {
        renderStep({ isUploadingDocument: { ...NOT_UPLOADING, partnershipDeed: true } });

        expect(screen.getByText('Uploading…')).toBeInTheDocument();
        expect(cardFor('Partnership Deed')).toHaveTextContent('Uploading…');
    });

    it('shows the step-level error only once documents is touched', () => {
        const { unmount } = renderStep({ errors: { documents: 'Please upload at least one document' } });
        expect(screen.queryByText('Please upload at least one document')).not.toBeInTheDocument();
        unmount();

        renderStep({
            errors: { documents: 'Please upload at least one document' },
            touched: { documents: true },
        });
        expect(screen.getByText('Please upload at least one document')).toBeInTheDocument();
    });
});
