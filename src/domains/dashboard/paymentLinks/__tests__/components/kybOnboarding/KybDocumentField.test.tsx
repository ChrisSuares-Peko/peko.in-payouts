import { ComponentProps } from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import KybDocumentField from '../../../components/kybOnboarding/KybDocumentField';
import {
    CERTIFICATE_OF_INCORPORATION,
    SIGNATORY_AUTHORITY,
    documentOf,
    uploadedOf,
} from '../../fixtures/kyb';

const renderField = (props: Partial<ComponentProps<typeof KybDocumentField>> = {}) => {
    const onUpload = vi.fn();
    const onRemove = vi.fn();
    const view = render(
        <KybDocumentField
            document={SIGNATORY_AUTHORITY}
            accept=".pdf,.jpg,.jpeg,.png"
            uploading={false}
            removing={false}
            disabled={false}
            error={null}
            onUpload={onUpload}
            onRemove={onRemove}
            {...props}
        />
    );
    return { ...view, onUpload, onRemove };
};

const browseButton = () => screen.getByText('Browse File').closest('button') as HTMLElement;
const removeButton = () => screen.getByRole('button', { name: 'Remove Signatory Authority' });

describe('KybDocumentField', () => {
    it('names a required document with its hint and limit and asks for a file', () => {
        renderField();

        expect(screen.getByText('Signatory Authority')).toBeInTheDocument();
        expect(screen.getByText('*')).toBeInTheDocument();
        expect(screen.getByText('Signed authority letter · Up to 5 MB')).toBeInTheDocument();
        expect(screen.getByText('Upload File')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    });

    it('shows only the limit when the document has no hint, and no star when it is optional', () => {
        renderField({
            document: documentOf('PaymentLink_Extra', 'Extra Document', { required: false }),
        });

        expect(screen.getByText('Up to 5 MB')).toBeInTheDocument();
        expect(screen.queryByText('*')).not.toBeInTheDocument();
    });

    it('shows the larger limit of a business record', () => {
        renderField({ document: CERTIFICATE_OF_INCORPORATION });

        expect(screen.getByText('Up to 20 MB')).toBeInTheDocument();
    });

    it('shows the uploaded file with its size and offers to remove it', () => {
        const { onRemove } = renderField({ uploaded: uploadedOf('authority.pdf') });

        expect(screen.getByText('authority.pdf · 1.5 KB')).toBeInTheDocument();

        fireEvent.click(removeButton());

        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it('names an uploaded file generically when its name is unknown', () => {
        renderField({ uploaded: uploadedOf(null) });

        expect(screen.getByText('Uploaded file · 1.5 KB')).toBeInTheDocument();
    });

    it('limits the picker to the accepted formats and hands the chosen file over', async () => {
        const { container, onUpload } = renderField();
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;
        const file = new File(['%PDF'], 'authority.pdf', { type: 'application/pdf' });

        expect(input).toHaveAttribute('accept', '.pdf,.jpg,.jpeg,.png');

        fireEvent.change(input, { target: { files: [file] } });

        await waitFor(() => expect(onUpload).toHaveBeenCalledWith(file));
        expect(onUpload).toHaveBeenCalledTimes(1);
    });

    it('shows the upload in progress', () => {
        renderField({ uploaded: uploadedOf('authority.pdf'), uploading: true });

        expect(screen.getByText('Uploading…')).toBeInTheDocument();
        expect(browseButton()).toHaveClass('ant-btn-loading');
    });

    it('shows the removal in progress on the remove button', () => {
        renderField({ uploaded: uploadedOf('authority.pdf'), removing: true });

        expect(removeButton()).toHaveClass('ant-btn-loading');
        expect(browseButton()).not.toHaveClass('ant-btn-loading');
    });

    it('disables both actions while the form is busy', () => {
        renderField({ uploaded: uploadedOf('authority.pdf'), disabled: true });

        expect(browseButton()).toBeDisabled();
        expect(removeButton()).toBeDisabled();
    });

    it('shows its error and marks itself for the scroll to the first error', () => {
        renderField({ error: 'Please upload the Signatory Authority' });

        expect(screen.getByText('Please upload the Signatory Authority')).toBeInTheDocument();
        expect(screen.getByTestId('kyb-document-PaymentLink_Signatory_Authority')).toHaveAttribute(
            'data-form-error',
            'true'
        );
    });
});
