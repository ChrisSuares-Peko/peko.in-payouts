import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { accessKeys } from '@utils/accessKeys';

import BeneficiaryCard from '../../components/BeneficiaryCard';
import useFetchBillApi from '../../hooks/useFetchBillApi';
import { Beneficiary } from '../../types/index';
import { billPayments } from '../../utils/data';

// Mock the custom hook used in the component
vi.mock('../../hooks/useFetchBillApi', () => ({
    __esModule: true,
    default: vi.fn(),
}));

// The plan drawer is driven by useFetchBillApi state; not under test here.
vi.mock('../../components/BbpsPlanDrawer', () => ({
    default: () => null,
}));

describe('BeneficiaryCard Component', () => {
    const mockHandleEdit = vi.fn();
    const mockHandleBeneficiaryPayment = vi.fn();

    const hookState = (overrides: Record<string, unknown> = {}) => ({
        handleBeneficiaryPayment: mockHandleBeneficiaryPayment,
        isLoading: false,
        billerPlans: [],
        isPlanDrawerOpen: false,
        setIsPlanDrawerOpen: vi.fn(),
        handlePlanSelect: vi.fn(),
        ...overrides,
    });

    beforeEach(() => {
        vi.clearAllMocks();
        (useFetchBillApi as Mock).mockReturnValue(hookState());
    });

    const beneficiary: Beneficiary = {
        name: 'John Doe',
        billerId: '1',
        accessKey: 'testAccessKey',
        serviceProvider: 'Electricity',
        serviceOperator: { serviceProvider: 'Electricity', serviceImage: 'Electricity.svg' },
        customerParams: [
            { name: 'param1', value: 'value1' },
            { name: 'param2', value: 'value2' },
        ],
        id: 0,
        phoneNo: '',
        providerCircle: '',
        isActive: false,
        createdAt: '',
        updatedAt: '',
        credentialId: 0,
    };

    it('should render the beneficiary card with correct data', () => {
        render(<BeneficiaryCard beneficiary={beneficiary} handleEdit={mockHandleEdit} />);

        // Check if the beneficiary name and service provider are displayed
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('Electricity')).toBeInTheDocument();

        // Check if the customer param is rendered
        expect(screen.getByText('value1 (Electricity)')).toBeInTheDocument();
    });

    it('should call handleEdit when edit button is clicked', () => {
        render(<BeneficiaryCard beneficiary={beneficiary} handleEdit={mockHandleEdit} />);

        // Simulate clicking the edit button
        fireEvent.click(screen.getByText('Edit'));

        // Ensure that the handleEdit function is called
        expect(mockHandleEdit).toHaveBeenCalledTimes(1);
    });

    it('should hand the beneficiary to handleBeneficiaryPayment when Pay Now is clicked', async () => {
        render(<BeneficiaryCard beneficiary={beneficiary} handleEdit={mockHandleEdit} />);

        fireEvent.click(screen.getByText('Pay Now'));

        // The hook builds the biller params from the beneficiary itself.
        await waitFor(() => {
            expect(mockHandleBeneficiaryPayment).toHaveBeenCalledWith(beneficiary);
        });
    });

    it('should show loading state when isLoading is true', () => {
        (useFetchBillApi as Mock).mockReturnValue(hookState({ isLoading: true }));

        render(<BeneficiaryCard beneficiary={beneficiary} handleEdit={mockHandleEdit} />);

        // Ensure the Pay Now button shows a loading spinner
        const payNowButton = screen.getByRole('button', { name: /pay now/i });
        expect(payNowButton).toHaveClass('ant-btn-loading');
    });

    it('falls back to the API service image when no local service matches', () => {
        render(<BeneficiaryCard beneficiary={beneficiary} handleEdit={mockHandleEdit} />);
        expect(screen.getByRole('img')).toHaveAttribute(
            'src',
            expect.stringContaining('Electricity.svg')
        );
    });

    it('prefers the local service icon when the access key matches a known service', () => {
        const electricityService = billPayments.find(s => s.accessKey === accessKeys.electricity)!;
        render(
            <BeneficiaryCard
                beneficiary={{ ...beneficiary, accessKey: accessKeys.electricity }}
                handleEdit={mockHandleEdit}
            />
        );
        expect(screen.getByRole('img')).toHaveAttribute('src', electricityService.icon);
    });

    it('renders a Traffic Challan beneficiary with its vehicle number and a fetch action', () => {
        const challanBeneficiary: Beneficiary = {
            ...beneficiary,
            accessKey: 'droom_traffic_challan',
            billerId: null,
            serviceProvider: '',
            serviceOperator: { serviceProvider: '', serviceImage: '' },
            customerParams: [{ name: 'vehicleNumber', value: 'BR28S5870' }],
        };

        render(<BeneficiaryCard beneficiary={challanBeneficiary} handleEdit={mockHandleEdit} />);

        expect(screen.getByText('Traffic Challan')).toBeInTheDocument();
        expect(screen.getByText('BR28S5870')).toBeInTheDocument();
        expect(screen.queryByText(/\(\)/)).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /fetch challans/i }));
        expect(mockHandleBeneficiaryPayment).toHaveBeenCalledWith(challanBeneficiary);
    });
});
