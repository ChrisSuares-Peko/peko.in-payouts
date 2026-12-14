import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AmendmentReviewStep from '../../../components/amendment/AmendmentReviewStep';
import { EMPTY_AMENDMENT_VALUES } from '../../../utils/gstAmendmentForm';

const mockPreview = vi.fn();

vi.mock('../../../components/amendment/AmendmentPreview', () => ({
    default: (props: { businessName: string; isRevocation: boolean; onEdit: (step: number) => void }) => {
        mockPreview(props);
        return (
            <button type="button" data-testid="preview" onClick={() => props.onEdit(0)}>
                preview:{props.businessName}:{String(props.isRevocation)}
            </button>
        );
    },
}));

vi.setConfig({ testTimeout: 30000 });

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';
const CONFIRM_ERROR = 'Please confirm the details before submitting.';

const onConfirmChange = vi.fn();
const onEdit = vi.fn();
const onBack = vi.fn();
const onSubmit = vi.fn();

const renderStep = (props: Partial<Parameters<typeof AmendmentReviewStep>[0]> = {}) =>
    render(
        <AmendmentReviewStep
            values={{ ...EMPTY_AMENDMENT_VALUES, gstin: '29ABCDE1234F1Z5' }}
            businessName="Peko Pvt Ltd"
            isPreviewConfirmed={false}
            onConfirmChange={onConfirmChange}
            onEdit={onEdit}
            onBack={onBack}
            onSubmit={onSubmit}
            isSubmitting={false}
            isRevocation={false}
            {...props}
        />
    );

describe('AmendmentReviewStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the preview with the values, business name and revocation flag', () => {
        renderStep({ isRevocation: true });

        expect(screen.getByTestId('preview')).toHaveTextContent('preview:Peko Pvt Ltd:true');
        expect(mockPreview).toHaveBeenCalledWith(
            expect.objectContaining({
                values: expect.objectContaining({ gstin: '29ABCDE1234F1Z5' }),
                businessName: 'Peko Pvt Ltd',
                isRevocation: true,
            })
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

    it('shows an error and does not submit when not confirmed', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Submit Amendment' }));

        expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('clears the error once the checkbox is checked', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Submit Amendment' }));
        expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('reports unchecking without showing the error', () => {
        renderStep({ isPreviewConfirmed: true });

        fireEvent.click(screen.getByRole('checkbox', { name: CONFIRM_TEXT }));

        expect(onConfirmChange).toHaveBeenCalledWith(false);
        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('submits when confirmed', () => {
        renderStep({ isPreviewConfirmed: true });

        fireEvent.click(screen.getByRole('button', { name: 'Submit Amendment' }));

        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('calls onBack from the Back button', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(onBack).toHaveBeenCalled();
    });

    it('shows a loading submit button while submitting', () => {
        renderStep({ isSubmitting: true });

        expect(screen.getByRole('button', { name: /Submit Amendment/ })).toHaveClass('ant-btn-loading');
    });
});
