import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import FssaiReviewStep from '../../../components/fssai/FssaiReviewStep';
import { EMPTY_FSSAI_VALUES } from '../../../utils/fssaiForm';

vi.mock('../../../components/fssai/FssaiPreview', () => ({
    default: () => <div data-testid="preview" />,
}));

const onSubmit = vi.fn();
const onConfirmChange = vi.fn();
const CONFIRM_ERROR = 'Please confirm the details before submitting.';

const renderStep = (isPreviewConfirmed: boolean) =>
    render(
        <FssaiReviewStep
            values={EMPTY_FSSAI_VALUES}
            businessName="Acme Foods"
            kindOfBusinessRows={[]}
            selectedFoodProducts={[]}
            isPreviewConfirmed={isPreviewConfirmed}
            onConfirmChange={onConfirmChange}
            onEdit={vi.fn()}
            onBack={vi.fn()}
            isSubmitting={false}
            onSubmit={onSubmit}
        />
    );

describe('FssaiReviewStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('blocks submit and shows an error until the details are confirmed', () => {
        renderStep(false);

        fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByText(CONFIRM_ERROR)).toBeInTheDocument();
    });

    it('clears the error once the confirmation is ticked', () => {
        renderStep(false);
        fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

        fireEvent.click(screen.getByRole('checkbox'));

        expect(onConfirmChange).toHaveBeenCalledWith(true);
        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });

    it('submits once confirmed', () => {
        renderStep(true);

        fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

        expect(onSubmit).toHaveBeenCalled();
        expect(screen.queryByText(CONFIRM_ERROR)).not.toBeInTheDocument();
    });
});
