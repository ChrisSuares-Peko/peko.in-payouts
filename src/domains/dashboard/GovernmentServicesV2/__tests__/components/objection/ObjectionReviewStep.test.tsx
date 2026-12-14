import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ObjectionReviewStep from '../../../components/objection/ObjectionReviewStep';
import { EMPTY_OBJECTION_VALUES } from '../../../utils/objectionForm';

const mockPreview = vi.fn();

vi.mock('../../../components/objection/ObjectionPreview', () => ({
    default: (props: { authorizedPersonLabel: string; onEdit: (step: number) => void }) => {
        mockPreview(props);
        return (
            <button type="button" data-testid="preview" onClick={() => props.onEdit(0)}>
                preview:{props.authorizedPersonLabel}
            </button>
        );
    },
}));

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';

const onConfirmChange = vi.fn();
const onEdit = vi.fn();
const onBack = vi.fn();
const onSubmit = vi.fn();

const renderStep = (props: Partial<Parameters<typeof ObjectionReviewStep>[0]> = {}) =>
    render(
        <ObjectionReviewStep
            values={{ ...EMPTY_OBJECTION_VALUES, brand: 'Peko' }}
            authorizedPersonLabel="John Doe"
            isPreviewConfirmed={false}
            onConfirmChange={onConfirmChange}
            onEdit={onEdit}
            onBack={onBack}
            onSubmit={onSubmit}
            isSubmitting={false}
            {...props}
        />
    );

describe('ObjectionReviewStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the preview with the values and authorized person label', () => {
        renderStep();

        expect(screen.getByTestId('preview')).toHaveTextContent('preview:John Doe');
        expect(mockPreview).toHaveBeenCalledWith(
            expect.objectContaining({ values: expect.objectContaining({ brand: 'Peko' }), authorizedPersonLabel: 'John Doe' })
        );
    });

    it('passes onEdit through to the preview', () => {
        renderStep();

        fireEvent.click(screen.getByTestId('preview'));

        expect(onEdit).toHaveBeenCalledWith(0);
    });

    it('reflects the confirmed state on the checkbox', () => {
        renderStep({ isPreviewConfirmed: true });

        expect(screen.getByRole('checkbox', { name: CONFIRM_TEXT })).toBeChecked();
    });

    it('calls onConfirmChange when the checkbox is toggled', () => {
        renderStep();

        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(onConfirmChange).toHaveBeenCalledWith(true);
    });

    it('blocks submit and shows an error until the details are confirmed', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByText('Please confirm the details before submitting.')).toBeInTheDocument();
    });

    it('clears the confirm error once the checkbox is ticked', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));
        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(screen.queryByText('Please confirm the details before submitting.')).not.toBeInTheDocument();
    });

    it('reports false when the checkbox is unticked', () => {
        renderStep({ isPreviewConfirmed: true });
        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(onConfirmChange).toHaveBeenCalledWith(false);
        expect(screen.queryByText('Please confirm the details before submitting.')).not.toBeInTheDocument();
    });

    it('submits when the details are confirmed', () => {
        renderStep({ isPreviewConfirmed: true });

        fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Please confirm the details before submitting.')).not.toBeInTheDocument();
    });

    it('calls onBack when Back is clicked', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('shows a loading state on Submit while submitting', () => {
        renderStep({ isSubmitting: true });

        expect(screen.getByRole('button', { name: /Submit Application/ })).toHaveClass('ant-btn-loading');
    });
});
