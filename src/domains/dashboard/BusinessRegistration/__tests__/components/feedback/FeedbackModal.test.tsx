import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import FeedbackModal from '../../../components/feedback/FeedbackModal';

const { dispatchMock, submitFeedbackMock, breakpoint } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    submitFeedbackMock: vi.fn(),
    breakpoint: { md: true } as Record<string, boolean>,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel({ reducer: { auth: { id: 4, role: 'corporate' } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({
    submitFeedback: submitFeedbackMock,
}));

vi.mock('antd', async importOriginal => {
    const actual = await importOriginal<typeof import('antd')>();
    return {
        ...actual,
        Grid: { ...actual.Grid, useBreakpoint: () => breakpoint },
    };
});

const props = {
    open: true,
    rmName: 'priya sharma',
    rmRole: 'Senior RM',
    serviceName: 'Private Limited Company Registration',
    applicationId: 'APP1',
    engagementId: 555,
};

const renderModal = () => {
    const onSubmitted = vi.fn();
    const onSkip = vi.fn();
    const onCancel = vi.fn();
    render(<FeedbackModal {...props} onSubmitted={onSubmitted} onSkip={onSkip} onCancel={onCancel} />);
    return { onSubmitted, onSkip, onCancel };
};

const submitBtn = () => screen.getByRole('button', { name: /submit feedback/i });

describe('FeedbackModal', () => {
    beforeEach(() => {
        dispatchMock.mockReset();
        submitFeedbackMock.mockReset();
        breakpoint.md = true;
    });

    it('shows RM initials and the uppercased name in the prompt', () => {
        renderModal();
        expect(screen.getByText('PS')).toBeInTheDocument();
        expect(screen.getByText('PRIYA SHARMA')).toBeInTheDocument();
    });

    it('requires a rating before submitting', async () => {
        const { onSubmitted } = renderModal();
        fireEvent.click(submitBtn());
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Please select a rating before submitting.', variant: 'error' })
            )
        );
        expect(submitFeedbackMock).not.toHaveBeenCalled();
        expect(onSubmitted).not.toHaveBeenCalled();
    });

    it('submits rating, trimmed feedback and desktop device type, then calls onSubmitted', async () => {
        submitFeedbackMock.mockResolvedValue({ ok: true });
        const { onSubmitted } = renderModal();
        fireEvent.click(screen.getByRole('button', { name: /good/i }));
        fireEvent.change(screen.getByRole('textbox'), { target: { value: '  Very helpful  ' } });
        fireEvent.click(submitBtn());

        await waitFor(() =>
            expect(submitFeedbackMock).toHaveBeenCalledWith({
                userId: 4,
                userType: 'corporate',
                applicationId: 'APP1',
                engagementId: 555,
                rating: 4,
                feedback: 'Very helpful',
                deviceType: 'desktop',
            })
        );
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Thank you! Your feedback has been submitted.', variant: 'success' })
            )
        );
        expect(onSubmitted).toHaveBeenCalledTimes(1);
    });

    it('reports deviceType mobile below the md breakpoint', async () => {
        breakpoint.md = false;
        submitFeedbackMock.mockResolvedValue(true);
        renderModal();
        fireEvent.click(screen.getByRole('button', { name: /terrible/i }));
        fireEvent.click(submitBtn());
        await waitFor(() =>
            expect(submitFeedbackMock).toHaveBeenCalledWith(
                expect.objectContaining({ rating: 1, feedback: '', deviceType: 'mobile' })
            )
        );
    });

    it('shows an error toast and does not continue when submit fails', async () => {
        submitFeedbackMock.mockResolvedValue(false);
        const { onSubmitted } = renderModal();
        fireEvent.click(screen.getByRole('button', { name: /excellent/i }));
        fireEvent.click(submitBtn());
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ description: 'Could not submit your feedback. Please try again.', variant: 'error' })
            )
        );
        expect(onSubmitted).not.toHaveBeenCalled();
        expect(submitBtn()).not.toBeDisabled();
    });

    it('Back skips without submitting', () => {
        const { onSkip } = renderModal();
        fireEvent.click(screen.getByRole('button', { name: /^back$/i }));
        expect(onSkip).toHaveBeenCalledTimes(1);
        expect(submitFeedbackMock).not.toHaveBeenCalled();
    });
});
