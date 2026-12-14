import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';
import { accessKeys } from '@utils/accessKeys';

import BeneficiaryForm from '../../../components/forms/BeneficiaryForm'; // Adjust import path
import { CHALLAN_VEHICLE_PARAM } from '../../../utils/beneficiaryForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
    useAppSelector: vi.fn(),
}));

// Stable references — the provider list feeds the form's edit-resolution effect.
const PROVIDERS = [{ value: 'biller_1', label: 'Provider One', customerParams: [] }];
vi.mock('../../../hooks/useServiceProviderApi', () => ({
    default: () => ({
        serviceProviderData: PROVIDERS,
        isLoading: false,
        isLoadingMore: false,
        hasMore: false,
        loadMoreServiceProviders: vi.fn(),
        handleServiceProviderSearch: vi.fn(),
        resetSearchIfDirty: vi.fn(),
    }),
}));

const mockSetSelectedBillerData = vi.fn();

const renderWithFormik = (ui: React.ReactElement, initialValues = {}) =>
    render(
        <Formik initialValues={initialValues} onSubmit={() => {}}>
            {ui}
        </Formik>
    );

describe('BeneficiaryForm', () => {
    const mockSetService = vi.fn();
    const role = 'admin';
    const id = 123;
    beforeEach(() => {
        cleanup();
        (useAppSelector as Mock).mockImplementation(callback =>
            callback({
                reducer: {
                    auth: {
                        role,
                        id,
                    },
                    beneficiary: { isLoading: false, refresh: false, beneficiaryData: [] },
                    user: { user: { mobileNo: '' } },
                },
            })
        );
    });
    it('renders all required form inputs', () => {
        renderWithFormik(
            <BeneficiaryForm
                service={accessKeys.water}
                setService={mockSetService}
                accessKeyName=""
                selectedBillerData={[]}
                setSelectedBillerData={mockSetSelectedBillerData}
                editValues={null}
            />,
            { accessKey: '', name: '', billerId: '' }
        );

        // A chosen service shows both the service select and the service-provider select.
        expect(screen.getAllByRole('combobox')).toHaveLength(2);
        expect(screen.getAllByText('Select Service').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Select Service Provider').length).toBeGreaterThan(0);
        expect(screen.getByText(/Beneficiary Name/i)).toBeInTheDocument();
    });

    // it('calls handleChange when service provider is selected', async () => {
    //     renderWithFormik(
    //         <BeneficiaryForm
    //             accessKeyName=""
    //             selectedBillerData={[]}
    //             setSelectedBillerData={mockSetSelectedBillerData}
    //             editValues={null}
    //         />,
    //         { accessKey: '', name: '', billerId: '' }
    //     );

    //     const serviceProviderDropdown = screen.getByText('Select Service');

    //     fireEvent.mouseDown(serviceProviderDropdown);
    //     const option = await screen.findByText('Option 1'); // Mock service provider name
    //     fireEvent.click(option);

    //     await waitFor(() => {
    //         expect(mockSetSelectedBillerData).toHaveBeenCalled();
    //     });
    // });

    // it('shows loading state when fetching service providers', () => {
    //     renderWithFormik(
    //         <BeneficiaryForm
    //             accessKeyName=""
    //             selectedBillerData={[]}
    //             setSelectedBillerData={mockSetSelectedBillerData}
    //             editValues={null}
    //         />,
    //         { accessKey: '', name: '', billerId: '' }
    //     );

    //     expect(screen.getByRole('progressbar')).toBeInTheDocument(); // Ant Design shows a spinner with `role="progressbar"`
    // });

    it('renders input fields dynamically when selectedBillerData is present', () => {
        const mockBillerData = [
            {
                paramName: 'Customer ID',
                isOptional: 'false',
                maxLength: 10,
                dataType: 'string',
                minLength: 1,
                regEx: '',
                values: '',
                visibility: true,
            },
        ];

        renderWithFormik(
            <BeneficiaryForm
                service={accessKeys.water}
                setService={mockSetService}
                accessKeyName=""
                selectedBillerData={mockBillerData}
                setSelectedBillerData={mockSetSelectedBillerData}
                editValues={null}
            />,
            { accessKey: '', name: '', billerId: '', 'Customer ID': '' }
        );

        expect(screen.getByPlaceholderText(/Customer ID/i)).toBeInTheDocument();
    });

    it('updates selectedBillerData when editing an existing beneficiary', async () => {
        const mockEditValues = {
            id: 123,
            accessKey: accessKeys.electricity,
            name: 'John Doe',
            phoneNo: '1234567890',
            serviceProvider: 'Provider1',
            providerCircle: 'Circle1',
            billerId: '123',
            isActive: true,
            credentialId: 123,
            customerParams: [{ name: 'Consumer Number', value: '55501234' }],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            serviceOperator: { serviceProvider: 'Provider1', serviceImage: 'image1.jpg' },
        };

        renderWithFormik(
            <BeneficiaryForm
                service={accessKeys.electricity}
                setService={mockSetService}
                accessKeyName=""
                selectedBillerData={[]}
                setSelectedBillerData={mockSetSelectedBillerData}
                editValues={mockEditValues}
            />,
            { accessKey: accessKeys.electricity, name: 'John Doe', billerId: '123' }
        );

        expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
        // The service select shows the service's display label, not its access key.
        expect(screen.getByText('Electricity Bill')).toBeInTheDocument();
        expect(mockSetService).toHaveBeenCalledWith(accessKeys.electricity);
        // Biller '123' isn't in the loaded provider list, so the fields are derived from the
        // saved customerParams instead of waiting for a manual re-select.
        await waitFor(() =>
            expect(mockSetSelectedBillerData).toHaveBeenLastCalledWith([
                expect.objectContaining({ paramName: 'Consumer Number', values: '55501234' }),
            ])
        );
    });

    it('asks only for the vehicle number when Traffic Challan is selected', () => {
        renderWithFormik(
            <BeneficiaryForm
                service={accessKeys.challan}
                setService={mockSetService}
                accessKeyName=""
                selectedBillerData={[CHALLAN_VEHICLE_PARAM]}
                setSelectedBillerData={mockSetSelectedBillerData}
                editValues={null}
            />,
            { accessKey: accessKeys.challan, name: '', billerId: '', vehicleNumber: '' }
        );

        expect(screen.queryByText('Select Service Provider')).not.toBeInTheDocument();
        expect(screen.getByText('Vehicle Registration Number')).toBeInTheDocument();
    });

    it('pins the vehicle-number field when editing a Traffic Challan beneficiary', () => {
        const challanBeneficiary = {
            id: 7,
            accessKey: accessKeys.challan,
            name: 'Jennifer',
            phoneNo: '',
            serviceProvider: '',
            providerCircle: '',
            billerId: null,
            isActive: true,
            credentialId: 123,
            customerParams: [{ name: 'vehicleNumber', value: 'KA01AB1234' }],
            createdAt: '',
            updatedAt: '',
            serviceOperator: { serviceProvider: '', serviceImage: '' },
        };

        renderWithFormik(
            <BeneficiaryForm
                service={accessKeys.challan}
                setService={mockSetService}
                accessKeyName=""
                selectedBillerData={[]}
                setSelectedBillerData={mockSetSelectedBillerData}
                editValues={challanBeneficiary}
            />,
            { accessKey: accessKeys.challan, name: 'Jennifer', billerId: '' }
        );

        expect(mockSetSelectedBillerData).toHaveBeenCalledWith([CHALLAN_VEHICLE_PARAM]);
        expect(screen.queryByText('Select Service Provider')).not.toBeInTheDocument();
    });
});
