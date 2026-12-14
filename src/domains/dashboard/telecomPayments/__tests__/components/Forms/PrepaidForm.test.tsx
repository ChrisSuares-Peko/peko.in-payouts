import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, Mock, test, vi } from 'vitest';

import { getPrepaidPlans } from '../../../api/index';
import PrepaidForm from '../../../components/forms/PrepaidForm';
import useGetNumberDetails from '../../../hooks/useGetNumberDetails';
import { clearPrepaidBeneficiary } from '../../../slice/beneficiarySlice';

// lottie-web needs a real canvas at import time, which jsdom doesn't provide.
vi.mock('react-lottie', () => ({
    default: () => <div data-testid="lottie-animation" />,
}));

const mockDispatch = vi.fn();
vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
    useAppSelector: (selector: any) =>
        selector({
            reducer: {
                auth: { id: '123', role: 'user' },
                benficiaryPrepaid: { prepaidBeneficiary: null },
                Prepaid: { prepaid: {} },
            },
        }),
}));

vi.mock('../../../api/index', () => ({
    getPrepaidPlans: vi.fn(),
}));

// Hook results must be referentially stable — they feed effect dependencies.
const STATE_DATA = [{ label: 'Delhi', value: 'DL' }];
const PREPAID_PROVIDERS = [{ label: 'Airtel', value: 'AIRTEL' }];

vi.mock('../../../hooks/useGeneralApi', () => ({
    default: () => ({ stateData: STATE_DATA }),
}));

vi.mock('../../../hooks/useMobileRechargeProviders', () => ({
    default: () => ({ prepaidProviders: PREPAID_PROVIDERS, isLoading: false }),
}));

const mockGetNumberData = vi.fn();
vi.mock('../../../hooks/useGetNumberDetails', () => ({
    default: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useLocation: vi.fn(),
    };
});

const PLANS = [{ id: 'p1', amount: 199 }];
const CATEGORIES = ['Popular'];

describe('PrepaidForm Component', () => {
    const onProceed = vi.fn();
    const trackEvent = vi.fn();
    const NO_LOOKUP = { getNumberData: mockGetNumberData, numberData: null, isLoading: false };

    beforeEach(() => {
        vi.clearAllMocks();
        // Submit tracking reads the global Moengage SDK, which jsdom doesn't define.
        vi.stubGlobal('Moengage', { track_event: trackEvent });
        (useLocation as Mock).mockReturnValue({ state: null });
        (useGetNumberDetails as Mock).mockReturnValue(NO_LOOKUP);
        (getPrepaidPlans as Mock).mockResolvedValue({ plans: PLANS, planCategory: CATEGORIES });
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    const renderComponent = () =>
        render(
            <MemoryRouter>
                <PrepaidForm onProceed={onProceed} />
            </MemoryRouter>
        );

    test('renders form fields correctly', () => {
        renderComponent();

        expect(screen.getByText('Mobile Number')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter Mobile number')).toBeInTheDocument();
        expect(screen.getByText('Service Provider')).toBeInTheDocument();
        expect(screen.getByText('Select Circle')).toBeInTheDocument();
        expect(screen.getByText('Save this number to Your Beneficiaries')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Proceed/i })).toBeInTheDocument();
    });

    test('shows validation errors when submitting empty form', async () => {
        renderComponent();

        fireEvent.click(screen.getByRole('button', { name: /Proceed/i }));

        expect(await screen.findByText('Please enter the mobile number')).toBeInTheDocument();
        expect(screen.getByText('Please select the service provider')).toBeInTheDocument();
        expect(screen.getByText('Please select the circle')).toBeInTheDocument();
        expect(getPrepaidPlans).not.toHaveBeenCalled();
        expect(onProceed).not.toHaveBeenCalled();
    });

    test('fetches plans and proceeds with labelled values for a prefilled beneficiary', async () => {
        (useLocation as Mock).mockReturnValue({
            state: { serviceProvider: 'AIRTEL', providerCircle: 'DL', phoneNo: '9876543210' },
        });

        renderComponent();

        expect(screen.getByPlaceholderText('Enter Mobile number')).toHaveValue('9876543210');
        fireEvent.click(screen.getByRole('button', { name: /Proceed/i }));

        await waitFor(() =>
            expect(getPrepaidPlans).toHaveBeenCalledWith({
                userType: 'user',
                userId: '123',
                serviceProvider: 'AIRTEL',
                location: 'DL',
                mobileNumber: '9876543210',
            })
        );
        await waitFor(() =>
            expect(onProceed).toHaveBeenCalledWith(
                expect.objectContaining({
                    serviceProvider: 'AIRTEL',
                    circle: 'DL',
                    mobileNumber: '9876543210',
                    providerLabel: 'Airtel',
                    circleLabel: 'Delhi',
                }),
                PLANS,
                CATEGORIES
            )
        );
        expect(trackEvent).toHaveBeenCalledWith('prepaid_details_submitted', {
            service_provider: 'AIRTEL',
            circle: 'DL',
            number: '9876543210',
        });
    });

    test('does not proceed when fetching plans fails', async () => {
        (getPrepaidPlans as Mock).mockResolvedValue(false);
        (useLocation as Mock).mockReturnValue({
            state: { serviceProvider: 'AIRTEL', providerCircle: 'DL', phoneNo: '9876543210' },
        });

        renderComponent();
        fireEvent.click(screen.getByRole('button', { name: /Proceed/i }));

        await waitFor(() => expect(getPrepaidPlans).toHaveBeenCalled());
        expect(onProceed).not.toHaveBeenCalled();
    });

    test('looks up the operator once a valid mobile number is typed', async () => {
        renderComponent();

        fireEvent.change(screen.getByPlaceholderText('Enter Mobile number'), {
            target: { value: '9876543210' },
        });

        await waitFor(() => expect(mockGetNumberData).toHaveBeenCalled());
    });

    test('asks for a beneficiary name when saving to beneficiaries', async () => {
        renderComponent();

        expect(screen.queryByPlaceholderText(/Enter a name/i)).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Save this number to Your Beneficiaries'));

        expect(await screen.findByPlaceholderText(/Enter a name/i)).toBeInTheDocument();
    });

    test('clears the selected prepaid beneficiary on unmount', () => {
        const { unmount } = renderComponent();

        unmount();

        expect(mockDispatch).toHaveBeenCalledWith(clearPrepaidBeneficiary());
    });
});
