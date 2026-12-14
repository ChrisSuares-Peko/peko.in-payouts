import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import FormComponent from '../../components/FormComponent';

const mockHandleSubmission = vi.fn();
vi.mock('../../hooks/useForm', () => ({
    default: () => ({
        handleSubmission: mockHandleSubmission,
        loading: false,
    }),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

// The component reads `state.reducer.user` and `state.reducer.works.formData`.
const mockState = {
    reducer: {
        user: { user: null },
        works: { formData: null },
    },
};

const fillValidForm = (requirement = 'I need a detailed plan') => {
    fireEvent.change(screen.getByPlaceholderText(/Enter POC Name/i), {
        target: { value: 'John Doe' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter Email ID/i), {
        target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter Mobile Number/i), {
        target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter requirement/i), {
        target: { value: requirement },
    });
};

describe('FormComponent', () => {
    const mockProps = {
        planId: '123',
        workId: 1,
        price: '999',
        planName: 'Pro Plan',
        workName: 'Work A',
    };
    beforeEach(() => {
        cleanup();
        vi.clearAllMocks();
        (useAppSelector as Mock).mockImplementation(selector => selector(mockState));
    });

    it('should render all input fields correctly', () => {
        render(<FormComponent {...mockProps} />);
        expect(screen.getByPlaceholderText(/Enter POC Name/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Enter Email ID/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Enter Mobile Number/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Enter requirement/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Submit/i })).toBeInTheDocument();
    });

    it('should show validation errors for required fields', async () => {
        render(<FormComponent {...mockProps} />);
        fireEvent.click(screen.getByRole('button', { name: /Submit/i }));

        await waitFor(() => {
            expect(screen.getByText(/Please enter the POC name/i)).toBeInTheDocument();
            expect(screen.getByText(/Please enter the email ID/i)).toBeInTheDocument();
            expect(screen.getByText(/Please enter the mobile number/i)).toBeInTheDocument();
            expect(screen.getByText(/Please enter the requirements/i)).toBeInTheDocument();
        });
        expect(mockHandleSubmission).not.toHaveBeenCalled();
    });

    it('should allow valid inputs and trigger submission', async () => {
        render(<FormComponent {...mockProps} />);

        fillValidForm();
        fireEvent.click(screen.getByRole('button', { name: /Submit/i }));

        await waitFor(() => {
            expect(mockHandleSubmission).toHaveBeenCalledWith({
                pocName: 'John Doe',
                email: 'john@example.com',
                mobile: '9876543210',
                requirement: 'I need a detailed plan',
                planId: '123',
                workId: 1,
                price: '999',
                planName: 'Pro Plan',
                workName: 'Work A',
            });
        });
    });

    it('should clear validation errors when user provides valid input', async () => {
        render(<FormComponent {...mockProps} />);

        fireEvent.click(screen.getByRole('button', { name: /Submit/i }));

        await waitFor(() => {
            expect(screen.getByText(/Please enter the POC name/i)).toBeInTheDocument();
        });

        fillValidForm('I need a detailed plan.');

        await waitFor(() => {
            expect(screen.queryByText(/Please enter the POC name/i)).not.toBeInTheDocument();
            expect(screen.queryByText(/Please enter the email ID/i)).not.toBeInTheDocument();
            expect(screen.queryByText(/Please enter the mobile number/i)).not.toBeInTheDocument();
            expect(screen.queryByText(/Please enter the requirements/i)).not.toBeInTheDocument();
        });
    });
});
