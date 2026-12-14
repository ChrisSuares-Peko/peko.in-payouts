import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { describe, expect, it, vi, beforeEach } from 'vitest';

import { BBPSCategoryName } from '@customtypes/general';
import useServiceProviderApi from '@src/domains/dashboard/billPayments/hooks/useServiceProviderApi';
import { accessKeys } from '@utils/accessKeys';

import PostpaidForm from '../../../components/forms/PostpaidForm';

const mockStore = configureStore();

// PostpaidForm renders billPayments' shared DetailPageForm, so its data hooks live there.
const PROVIDER = {
    value: '1',
    label: 'Provider 1',
    billerFetchRequiremet: 'MANDATORY',
    customerParams: [
        {
            paramName: 'Account Number',
            isOptional: 'false',
            maxLength: 15,
            minLength: 0,
            dataType: 'NUMERIC',
            regEx: '',
            values: '',
            visibility: true,
        },
    ],
};
const SERVICE_PROVIDERS = [PROVIDER];

vi.mock('@src/domains/dashboard/billPayments/hooks/useServiceProviderApi', () => ({
    default: vi.fn(() => ({
        serviceProviderData: SERVICE_PROVIDERS,
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMoreServiceProviders: vi.fn(),
        handleServiceProviderSearch: vi.fn(),
        resetSearchIfDirty: vi.fn(),
    })),
}));

const mockHandlePayment = vi.fn();
vi.mock('@src/domains/dashboard/billPayments/hooks/useFetchBillApi', () => ({
    default: () => ({
        handlePayment: mockHandlePayment,
        handlePlanSelect: vi.fn(),
        isLoading: false,
        billerPlans: [],
        isPlanDrawerOpen: false,
        setIsPlanDrawerOpen: vi.fn(),
    }),
}));

vi.mock('@src/domains/dashboard/billPayments/components/BbpsPlanDrawer', () => ({
    default: () => null,
}));

describe('PostpaidForm Component', () => {
    let store: any;

    beforeEach(() => {
        vi.clearAllMocks();
        store = mockStore({
            reducer: {
                user: { user: { mobileNo: '9000000000' } },
                billPayments: {
                    // A previously selected biller restores the provider and its fields.
                    bills: {
                        serviceProvider: '1',
                        'Account Number': '',
                    },
                },
            },
        });
    });

    const renderForm = () =>
        render(
            <Provider store={store}>
                <PostpaidForm />
            </Provider>
        );

    it('loads billers for the postpaid category', () => {
        renderForm();

        expect(useServiceProviderApi).toHaveBeenCalledWith(BBPSCategoryName.postpaid);
        expect(screen.getByText('Select Service Provider')).toBeInTheDocument();
    });

    it('displays customer parameter fields and View Bill for a fetch-mandatory biller', async () => {
        renderForm();

        expect(await screen.findByPlaceholderText('Enter Account Number')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'View Bill' })).toBeInTheDocument();
    });

    it('submits the form with correct values', async () => {
        renderForm();

        const input = await screen.findByPlaceholderText('Enter Account Number');
        fireEvent.change(input, { target: { value: '9876543210' } });
        fireEvent.click(screen.getByRole('button', { name: 'View Bill' }));

        await waitFor(() => {
            expect(mockHandlePayment).toHaveBeenCalledWith(
                expect.objectContaining({
                    serviceProvider: '1',
                    'Account Number': '9876543210',
                }),
                accessKeys.postpaid,
                'Provider 1',
                '9000000000',
                PROVIDER
            );
        });
    });

    it('requires mandatory customer parameters before submitting', async () => {
        renderForm();

        await screen.findByPlaceholderText('Enter Account Number');
        fireEvent.click(screen.getByRole('button', { name: 'View Bill' }));

        expect(await screen.findByText(/Please enter account number/i)).toBeInTheDocument();
        expect(mockHandlePayment).not.toHaveBeenCalled();
    });
});
