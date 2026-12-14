import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';
import { accessKeys } from '@utils/accessKeys';

import DetailPageForm from '../../../components/forms/DetailPageForm';
import useServiceProviderApi from '../../../hooks/useServiceProviderApi';

const mockHandlePayment = vi.fn();
vi.mock('../../../hooks/useFetchBillApi', () => ({
    default: () => ({
        handlePayment: mockHandlePayment,
        handlePlanSelect: vi.fn(),
        isLoading: false,
        billerPlans: [],
        isPlanDrawerOpen: false,
        setIsPlanDrawerOpen: vi.fn(),
    }),
}));

vi.mock('../../../components/BbpsPlanDrawer', () => ({
    default: () => null,
}));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => vi.fn(),
    useAppSelector: vi.fn(),
}));

const param = (paramName: string, overrides: Record<string, unknown> = {}) => ({
    paramName,
    isOptional: 'false',
    dataType: 'NUMERIC',
    maxLength: 15,
    minLength: 0,
    regEx: '',
    values: '',
    visibility: true,
    ...overrides,
});

const FETCH_PROVIDER = {
    label: 'Provider 1',
    value: 'provider_1',
    billerFetchRequiremet: 'MANDATORY',
    customerParams: [param('Account Number')],
};
const QUICK_PAY_PROVIDER = {
    label: 'Provider 2',
    value: 'provider_2',
    billerFetchRequiremet: 'NOT_SUPPORTED',
    billerSupportBillValidation: 'NOT_SUPPORTED',
    customerParams: [param('Customer ID', { dataType: 'ALPHANUMERIC' })],
};
const LPG_PROVIDER = {
    label: 'Gas Co',
    value: 'gas_1',
    billerFetchRequiremet: 'MANDATORY',
    customerParams: [param('Mobile Number')],
};
const PROVIDERS = [FETCH_PROVIDER, QUICK_PAY_PROVIDER, LPG_PROVIDER];

vi.mock('../../../hooks/useServiceProviderApi', () => ({
    default: vi.fn(() => ({
        serviceProviderData: PROVIDERS,
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMoreServiceProviders: vi.fn(),
        handleServiceProviderSearch: vi.fn(),
        resetSearchIfDirty: vi.fn(),
    })),
}));

const mockUseAppSelector = useAppSelector as Mock;

const selectProvider = async (label: string) => {
    fireEvent.mouseDown(screen.getByRole('combobox'));
    fireEvent.click(await screen.findByText(label));
};

describe('DetailPageForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        cleanup();
        mockUseAppSelector.mockImplementation(selector =>
            selector({
                reducer: {
                    billPayments: { bills: {} },
                    user: { user: { mobileNo: '9000000000' } },
                },
            })
        );
    });

    it('renders the provider select and a Continue button before a biller is chosen', () => {
        render(<DetailPageForm serviceCategory="Electricity" accessKeyName="electricity" />);

        expect(useServiceProviderApi).toHaveBeenCalledWith('Electricity');
        expect(screen.getByRole('combobox')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    it('renders the biller fields and View Bill for a fetch-mandatory biller', async () => {
        render(<DetailPageForm serviceCategory="Electricity" accessKeyName="electricity" />);

        await selectProvider('Provider 1');

        const accountNumberInput = (await screen.findByPlaceholderText(
            'Enter Account Number'
        )) as HTMLInputElement;
        fireEvent.change(accountNumberInput, { target: { value: '123456' } });
        expect(accountNumberInput.value).toBe('123456');
        expect(screen.getByRole('button', { name: 'View Bill' })).toBeInTheDocument();
    });

    it('submits the form with correct values', async () => {
        render(<DetailPageForm serviceCategory="Electricity" accessKeyName="electricity" />);

        await selectProvider('Provider 1');
        fireEvent.change(await screen.findByPlaceholderText('Enter Account Number'), {
            target: { value: '123456' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'View Bill' }));

        await waitFor(() =>
            expect(mockHandlePayment).toHaveBeenCalledWith(
                expect.objectContaining({
                    serviceProvider: 'provider_1',
                    'Account Number': '123456',
                }),
                'electricity',
                'Provider 1',
                '9000000000',
                FETCH_PROVIDER
            )
        );
    });

    it('asks for an amount when the biller supports neither fetch nor validation (quick pay)', async () => {
        render(<DetailPageForm serviceCategory="Electricity" accessKeyName="electricity" />);

        await selectProvider('Provider 2');

        expect(await screen.findByPlaceholderText('Enter amount')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    it('locks mobile-number fields to the registered mobile for LPG', async () => {
        render(<DetailPageForm serviceCategory="LPG" accessKeyName={accessKeys.lpg} />);

        await selectProvider('Gas Co');

        const mobileInput = await screen.findByPlaceholderText('Enter Mobile Number');
        expect(mobileInput).toHaveValue('9000000000');
        expect(mobileInput).toBeDisabled();
    });
});
