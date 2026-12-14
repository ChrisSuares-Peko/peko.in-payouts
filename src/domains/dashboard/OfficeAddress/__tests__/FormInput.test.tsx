import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import FormInput from '../components/FormInput';

vi.mock('@src/slices/apiSlice', async importOriginal => {
    const actual = (await importOriginal()) as any;
    return {
        ...actual,
        showToast: vi.fn(payload => ({ type: 'api/showToast', payload })),
    };
});

// Submission (file upload + payment redirect) is covered by the useForm tests
const mockHandleSubmission = vi.fn();
vi.mock('../hooks/useForm', () => ({
    default: () => ({ handleSubmission: mockHandleSubmission, isLoading: false }),
}));

// FormInput pre-fills the company name from the profile's basic info
let mockBasicInfo: { name?: string } | null = null;
vi.mock('@domains/dashboard/profile/hooks/useBasicInfoApi', () => ({
    default: () => ({ data: mockBasicInfo }),
}));

// Lightweight stand-ins for the file upload and date inputs that write straight to formik
vi.mock('../components/FileUploadInput', () => ({
    default: function MockFileUploadInput({ name }: { name: string }) {
        const { setFieldValue } = useFormikContext<any>();
        return (
            <input
                data-testid={`upload-${name}`}
                onChange={e => setFieldValue(name, e.target.value)}
            />
        );
    },
}));

vi.mock('@components/atomic/inputs/DatePickerInput', () => ({
    default: function MockDatePickerInput({ name, placeholder }: { name: string; placeholder?: string }) {
        const { setFieldValue } = useFormikContext<any>();
        return (
            <input
                placeholder={placeholder}
                onChange={e => setFieldValue(name, e.target.value)}
            />
        );
    },
}));

const mockStore = configureStore();
const buildStore = (workspaceId: string | null) => {
    const store = mockStore({
        reducer: {
            auth: { id: 1, role: 'user' },
            plan: { workspaceId },
        },
    });
    store.dispatch = vi.fn();
    return store;
};

const renderForm = (store: ReturnType<typeof buildStore>, locationRequired = false) =>
    render(
        <MemoryRouter>
            <Provider store={store}>
                <FormInput locationRequired={locationRequired} />
            </Provider>
        </MemoryRouter>
    );

const fillValidForm = () => {
    fireEvent.change(screen.getByPlaceholderText('Enter Company Name'), {
        target: { value: 'Test Company' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter Expiry Date'), {
        target: { value: '2030-01-01' },
    });
    fireEvent.change(screen.getByTestId('upload-visaDoc'), { target: { value: 'visa-base64' } });
    fireEvent.change(screen.getByTestId('upload-tradeLicenseDoc'), {
        target: { value: 'license-base64' },
    });
};

describe('FormInput Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockBasicInfo = null;
    });

    it('renders the form correctly', () => {
        mockBasicInfo = { name: 'Acme Corp' };
        renderForm(buildStore(null));

        expect(screen.getByText('Existing License')).toBeInTheDocument();
        expect(screen.getByText('New License')).toBeInTheDocument();
        expect(screen.getByText('Company Name')).toBeInTheDocument();
        expect(screen.getByText('Expiry Date')).toBeInTheDocument();
        expect(screen.getByText('Owner Visa Copy')).toBeInTheDocument();
        expect(screen.getByText('Trade License')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /submit/i })).toBeInTheDocument();
        // Company name is pre-filled from the profile
        expect(screen.getByPlaceholderText('Enter Company Name')).toHaveValue('Acme Corp');
    });

    it('shows validation errors and does not submit when required fields are empty', async () => {
        renderForm(buildStore('ws-1'));

        fireEvent.click(screen.getByRole('button', { name: /submit/i }));

        expect(await screen.findByText('Please enter the company name')).toBeInTheDocument();
        expect(mockHandleSubmission).not.toHaveBeenCalled();
    });

    it('shows validation error when location is required but not selected', async () => {
        const store = buildStore(null);
        renderForm(store, true);

        fillValidForm();
        fireEvent.click(screen.getByRole('button', { name: /submit/i }));

        await waitFor(() =>
            expect(showToast).toHaveBeenCalledWith({
                description: 'Please choose a workspace location',
                variant: 'warning',
            })
        );
        expect(store.dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'api/showToast',
                payload: expect.objectContaining({ variant: 'warning' }),
            })
        );
        expect(mockHandleSubmission).not.toHaveBeenCalled();
    });

    it('submits form successfully when valid inputs are provided', async () => {
        renderForm(buildStore('ws-1'), true);

        fillValidForm();
        fireEvent.click(screen.getByRole('button', { name: /submit/i }));

        await waitFor(() =>
            expect(mockHandleSubmission).toHaveBeenCalledWith(
                expect.objectContaining({
                    licenseType: 'existing',
                    companyName: 'Test Company',
                    expiryDate: '2030-01-01',
                    visaDoc: 'visa-base64',
                    tradeLicenseDoc: 'license-base64',
                })
            )
        );
        expect(showToast).not.toHaveBeenCalled();
    });
});
