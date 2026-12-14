import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CancellationReviewStep from '../../../components/cancellation/CancellationReviewStep';
import { EMPTY_CANCELLATION_VALUES } from '../../../utils/gstCancellationForm';

vi.setConfig({ testTimeout: 30000 });

const mockPreview = vi.fn();

vi.mock('../../../components/cancellation/CancellationPreview', () => ({
    default: (props: { businessName: string; onEdit: (step: number) => void }) => {
        mockPreview(props);
        return (
            <button type="button" data-testid="preview" onClick={() => props.onEdit(0)}>
                preview:{props.businessName}
            </button>
        );
    },
}));

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';
const CONFIRM_ERROR = 'Please confirm the details before submitting.';

const onConfirmChange = vi.fn();
const onEdit = vi.fn();
const onBack = vi.fn();
const onSubmit = vi.fn();

const renderStep = (props: Partial<Parameters<typeof CancellationReviewStep>[0]> = {}) =>
    render(
        <CancellationReviewStep
            values={{ ...EMPTY_CANCELLATION_VALUES, gstin: '29ABCDE1234F1Z5' }}
            businessName="Peko Pvt Ltd"
            isPreviewConfirmed={false}
            onConfirmChange={onConfirmChange}
            onEdit={onEdit}
            onBack={onBack}
            onSubmit={onSubmit}
            isSubmitting={false}
            {...props}
        />
    );

describe('CancellationReviewStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the preview with the values and business name', () => {
        renderStep();

        expect(screen.getByTestId('preview')).toHaveTextContent('preview:Peko Pvt Ltd');
        expect(mockPreview).toHaveBeenCalledWith(
            expect.objectContaining({
                values: expect.objectContaining({ gstin: '29ABCDE1234F1Z5' }),
                businessName: 'Peko Pvt Ltd',
            })
        );
    });

    it('passes onEdit through to the preview', () => {
        renderStep();

        fireEvent.click(screen.getByTestId('preview'));

        expect(onEdit).toHaveBeenCalledWith(0);
    });

    it('reflects the confirmed state on the checkbox', () => {
        const { unmount } = renderStep();
        expect(screen.getByRole('checkbox', { name: CONFIRM_TEXT })).not.toBeChecked();
        unmount();

        renderStep({ isPreviewConfirmed: true });
        expect(screen.getByRole('checkbox', { name: CONFIRM_TEXT })).toBeChecked();
    });

    it('reports checkbox changes', () => {
        renderStep();

        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(onConfirmChange).toHaveBeenCalledWith(true);
    });

    it('blocks submit and shows an error until confirmed', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Submit Cancellation' }));

        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();
    });

    it('hides the error once the user confirms', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Submit Cancellation' }));
        expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('reports an uncheck without showing the error', () => {
        renderStep({ isPreviewConfirmed: true });
        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(onConfirmChange).toHaveBeenCalledWith(false);
        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('submits when confirmed', () => {
        renderStep({ isPreviewConfirmed: true });

        fireEvent.click(screen.getByRole('button', { name: 'Submit Cancellation' }));

        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('goes back', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('shows a loading submit button while submitting', () => {
        renderStep({ isSubmitting: true });

        expect(screen.getByRole('button', { name: /Submit Cancellation/ })).toHaveClass('ant-btn-loading');
    });
});
