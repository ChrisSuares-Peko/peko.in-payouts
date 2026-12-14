import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, Mock, test, vi } from 'vitest';

import OrdersTable from '../../../components/billingHistory/OrderTable';
import useFilter from '../../../hooks/useFilter';
import usePurchaseHistory from '../../../hooks/usePurchaseHistory';

vi.mock('../../../hooks/usePurchaseHistory', () => ({
    __esModule: true,
    default: vi.fn(),
}));

vi.mock('../../../hooks/useDownloadInvoice', () => ({
    useDownloadInvoice: () => ({ getInvoiceData: vi.fn(), loadingKey: null }),
}));

vi.mock('../../../hooks/useFilter', () => ({
    __esModule: true,
    default: vi.fn(() => ({ handlePageChange: vi.fn() })),
}));

describe('OrdersTable Component', () => {
    const mockRefetch = vi.fn();
    const originalInnerWidth = window.innerWidth;

    beforeEach(() => {
        vi.clearAllMocks();
        // GenericTable folds columns that don't fit window.innerWidth (200px each);
        // jsdom's default 1024px would hide Status and Details.
        window.innerWidth = 1920;
    });

    afterEach(() => {
        window.innerWidth = originalInnerWidth;
    });

    test('renders loading state', () => {
        (usePurchaseHistory as Mock).mockReturnValue({
            data: [],
            isLoading: true,
            count: 0,
            refetch: mockRefetch,
        });

        render(<OrdersTable refresh={false} setRefresh={vi.fn()} />);

        expect(screen.getByText(/subscription history/i)).toBeInTheDocument();
        expect(document.querySelector('.ant-spin')).toBeInTheDocument();
    });

    test('renders table with data', async () => {
        (usePurchaseHistory as Mock).mockReturnValue({
            data: [
                {
                    id: 1,
                    subscriptionPaymentRefId: 'INV-001',
                    createdAt: '2024-01-10T10:30:00Z',
                    package: { packageName: 'Premium Plan' },
                    subscriptionAmountPaid: 4999,
                    status: 'ACTIVE',
                    isInvoice: true,
                },
            ],
            isLoading: false,
            count: 1,
            refetch: mockRefetch,
        });

        render(<OrdersTable refresh={false} setRefresh={vi.fn()} />);

        expect(await screen.findByText('INV-001')).toBeInTheDocument();
        expect(screen.getByText('Premium Plan')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('₹ 4,999.00')).toBeInTheDocument();
        expect(screen.getByText('Card')).toBeInTheDocument();
        expect(screen.getByText('Download Invoice')).toBeInTheDocument();
        expect(screen.getByText('Download Receipt')).toBeInTheDocument();
    });

    test('calls refetch when refresh is triggered', async () => {
        const setRefreshMock = vi.fn();
        (usePurchaseHistory as Mock).mockReturnValue({
            data: [],
            isLoading: false,
            count: 0,
            refetch: mockRefetch,
        });

        const { rerender } = render(<OrdersTable refresh setRefresh={setRefreshMock} />);

        await waitFor(() => expect(mockRefetch).toHaveBeenCalled());
        expect(setRefreshMock).toHaveBeenCalledWith(false);

        rerender(<OrdersTable refresh={false} setRefresh={setRefreshMock} />);
    });

    test('handles pagination change', () => {
        const mockHandlePageChange = vi.fn();
        (useFilter as Mock).mockReturnValue({ handlePageChange: mockHandlePageChange });
        (usePurchaseHistory as Mock).mockReturnValue({
            data: [
                {
                    id: 'INV-002',
                    subscriptionStartDate: new Date('2024-02-05T15:45:00Z'),
                    package: { packageName: 'Basic Plan' },
                    subscriptionAmountPaid: 1999,
                    status: 'EXPIRED',
                },
            ],
            isLoading: false,
            count: 10,
            refetch: mockRefetch,
        });

        render(<OrdersTable refresh={false} setRefresh={vi.fn()} />);

        fireEvent.click(screen.getByTitle(/next page/i));

        expect(mockHandlePageChange).toHaveBeenCalled();
    });
});
