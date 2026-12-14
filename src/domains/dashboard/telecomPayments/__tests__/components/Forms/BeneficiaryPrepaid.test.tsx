import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { accessKeys } from '@utils/accessKeys';

import AddBeneficiaryPrepaid from '../../../components/forms/BeneficiaryPrepaid';
import useGetNumberDetails from '../../../hooks/useGetNumberDetails';

// Hook results must be referentially stable: the component's effect depends on
// stateData / prepaidProviders and calls setFieldValue, so returning a fresh array
// on every render re-runs the effect forever (the test used to hang here).
const STATE_DATA = [
    { value: 'MH', label: 'Maharashtra' },
    { value: 'DL', label: 'Delhi' },
];
const PREPAID_PROVIDERS = [
    { value: 'AIRTEL', label: 'Airtel' },
    { value: 'JIO', label: 'Jio' },
];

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

const mockStore = configureStore();
const store = mockStore({
    reducer: {
        auth: {
            role: 'user',
            id: '123',
        },
    },
});

// Renders the live Formik values so the tests can assert on what the component set.
const FormValues = () => {
    const { values } = useFormikContext<any>();
    return <pre data-testid="form-values">{JSON.stringify(values)}</pre>;
};

const formValues = () => JSON.parse(screen.getByTestId('form-values').textContent || '{}');

const renderForm = (initialValues = { phoneNo: '', serviceProvider: '', providerCircle: '' }) =>
    render(
        <Provider store={store}>
            <Formik initialValues={initialValues} onSubmit={() => {}}>
                <>
                    <AddBeneficiaryPrepaid service="prepaid" />
                    <FormValues />
                </>
            </Formik>
        </Provider>
    );

describe('AddBeneficiaryPrepaid Component', () => {
    const NO_LOOKUP = { getNumberData: mockGetNumberData, numberData: null, isLoading: false };

    beforeEach(() => {
        vi.clearAllMocks();
        (useGetNumberDetails as Mock).mockReturnValue(NO_LOOKUP);
    });

    it('renders the mobile number, provider and circle fields', () => {
        renderForm();

        expect(screen.getByPlaceholderText('Example: 9896XXXXXX')).toBeInTheDocument();
        expect(screen.getByText('Service Provider')).toBeInTheDocument();
        // "Select Circle" is both the label and the placeholder.
        expect(screen.getAllByText('Select Circle').length).toBeGreaterThan(0);
    });

    it('sets the prepaid access key when there is no number lookup', async () => {
        renderForm();

        await waitFor(() => expect(formValues().accessKey).toBe(accessKeys.prepaid));
    });

    it('looks up the operator once a 10-digit number is typed', async () => {
        renderForm();

        fireEvent.change(screen.getByPlaceholderText('Example: 9896XXXXXX'), {
            target: { value: '9876543210' },
        });

        await waitFor(() => expect(mockGetNumberData).toHaveBeenCalled());
    });

    it('auto-fills provider and circle from the number lookup', async () => {
        const lookup = {
            ...NO_LOOKUP,
            numberData: {
                MobileNo: '9876543210',
                CurrentOperator: 'jio',
                CurrentLocation: 'delhi',
            },
        };
        (useGetNumberDetails as Mock).mockReturnValue(lookup);

        renderForm({ phoneNo: '9876543210', serviceProvider: '', providerCircle: '' });

        await waitFor(() =>
            expect(formValues()).toMatchObject({
                serviceProvider: 'JIO',
                providerCircle: 'DL',
                phoneNo: '9876543210',
            })
        );
    });
});
