import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import KybDocumentsSection from '../../../component/paymentLinksKyb/KybDocumentsSection';
import {
    GST_DOCUMENT,
    MISSING_DOCUMENT,
    OPTIONAL_DOCUMENT,
    PAN_DOCUMENT,
} from '../../fixtures/paymentLinksKyb';

const DOCUMENTS = [PAN_DOCUMENT, GST_DOCUMENT, MISSING_DOCUMENT, OPTIONAL_DOCUMENT];

const row = (documentName: string) => screen.getByTestId(`kyb-admin-document-${documentName}`);

const renderSection = (busyKey: string | null = null) => {
    const onOpen = vi.fn();
    render(<KybDocumentsSection documents={DOCUMENTS} busyKey={busyKey} onOpen={onOpen} />);
    return onOpen;
};

describe('KybDocumentsSection', () => {
    it('explains why there is nothing to check before an entity type is chosen', () => {
        render(<KybDocumentsSection documents={[]} busyKey={null} onOpen={vi.fn()} />);

        expect(
            screen.getByText(
                'The corporate has not chosen an entity type yet, so there are no documents.'
            )
        ).toBeInTheDocument();
    });

    it('shows the file name, size and upload date of an uploaded document', () => {
        renderSection();

        expect(within(row('PaymentLink_Pan')).getByText('Business PAN')).toBeInTheDocument();
        expect(
            within(row('PaymentLink_Pan')).getByText('pan.pdf · 1.5 KB · December 1, 2026')
        ).toBeInTheDocument();
    });

    it('names a file generically when its name is unknown', () => {
        renderSection();

        expect(
            within(row('PaymentLink_Gst')).getByText('Uploaded file · 2 MB · December 2, 2026')
        ).toBeInTheDocument();
    });

    it('flags a missing required document and plays down a missing optional one', () => {
        renderSection();

        expect(within(row('PaymentLink_Coi')).getByText('Not uploaded')).toHaveClass(
            'ant-typography-danger'
        );
        expect(within(row('PaymentLink_Other')).getByText('Not uploaded')).toHaveClass(
            'ant-typography-secondary'
        );
        expect(within(row('PaymentLink_Other')).getByText('Optional')).toBeInTheDocument();
        expect(within(row('PaymentLink_Coi')).queryByText('Optional')).not.toBeInTheDocument();
    });

    it('offers View and Download only for uploaded documents', () => {
        renderSection();

        expect(within(row('PaymentLink_Pan')).getAllByRole('button')).toHaveLength(2);
        expect(within(row('PaymentLink_Coi')).queryByRole('button')).not.toBeInTheDocument();
    });

    it('opens or downloads the chosen document', () => {
        const onOpen = renderSection();

        fireEvent.click(screen.getByRole('button', { name: 'View Business PAN' }));
        fireEvent.click(screen.getByRole('button', { name: 'Download GST certificate' }));

        expect(onOpen).toHaveBeenNthCalledWith(1, PAN_DOCUMENT, 'view');
        expect(onOpen).toHaveBeenNthCalledWith(2, GST_DOCUMENT, 'download');
    });

    it('spins the action in flight and holds every other action until it is done', () => {
        renderSection('view:PaymentLink_Pan');

        expect(screen.getByRole('button', { name: 'View Business PAN' })).toHaveClass(
            'ant-btn-loading'
        );
        expect(screen.getByRole('button', { name: 'Download Business PAN' })).not.toHaveClass(
            'ant-btn-loading'
        );
        expect(screen.getByRole('button', { name: 'Download GST certificate' })).toBeDisabled();
    });
});
