/* eslint-disable @typescript-eslint/no-unused-vars */
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import TableMobile from '../../components/TableMobile';

const mockStore = configureStore();

const { getInvoiceDataMock } = vi.hoisted(() => ({ getInvoiceDataMock: vi.fn() }));

vi.mock('../../hooks/useDownloadInvoice', () => ({
    useDownloadInvoice: () => ({
        getInvoiceData: getInvoiceDataMock,
        loadingTxnId: null,
        loadingType: null,
    }),
}));

describe('TableMobile Component', () => {
    let store: any;
    let mockGetInvoiceData: any;
    let mockTransaction: any;

    beforeEach(() => {
        store = mockStore({
            reducer: {
                auth: { role: 'admin', id: 123 },
            },
        });

        mockGetInvoiceData = vi.fn();

        mockTransaction = {
            amount: 500,
            date: '2024-02-15T10:30:00Z',
            status: 'Success',
            category: 'Recharge',
            operator: 'Airtel',
            transactionID: 123456,
            paymentMode: 'UPI',
            cashback: 50,
        };
    });

    const renderComponent = (isCashbackTable = false) =>
        render(
            <Provider store={store}>
                <TableMobile transaction={mockTransaction} isCashbackTable={isCashbackTable} />
            </Provider>
        );

    it('renders without crashing', () => {
        renderComponent();
        expect(screen.getByText('Airtel')).toBeInTheDocument();
        expect(screen.getByText(/₹ 500/)).toBeInTheDocument();
        expect(screen.getByText('Success')).toBeInTheDocument();
    });

    it('expands transaction details when clicking the arrow', () => {
        renderComponent();
        const arrowIcon = screen.getByRole('img', { hidden: true }); // Ant Design RightOutlined icon
        fireEvent.click(arrowIcon);

        expect(screen.getByText('Date :')).toBeInTheDocument();
        expect(screen.getByText('Order ID :')).toBeInTheDocument();
        expect(screen.getByText('Category :')).toBeInTheDocument();
        expect(screen.getByText('Payment Mode :')).toBeInTheDocument();
    });

    it('shows the payment mode exactly as the report hook formatted it', () => {
        mockTransaction.paymentMode = 'Credit Card + Wallet';
        renderComponent();
        fireEvent.click(screen.getByRole('img', { hidden: true }));

        expect(screen.getByText('Credit Card + Wallet')).toBeInTheDocument();
    });

    // Download Invoice is only offered when the row carries an invoice (isInvoice);
    // Download Receipt is offered for every successful transaction.
    it('calls getInvoiceData when clicking Download Invoice', async () => {
        getInvoiceDataMock.mockClear();
        mockTransaction.isInvoice = true;
        renderComponent();

        // Expand details section
        const arrowIcon = screen.getByRole('img', { hidden: true }); // RightOutlined icon
        fireEvent.click(arrowIcon);

        // Wait for button to appear
        const downloadButton = await screen.findByText(/Download Invoice/i);
        expect(downloadButton).toBeInTheDocument();

        // Click the button
        fireEvent.click(downloadButton);

        expect(getInvoiceDataMock).toHaveBeenCalledWith(123456, 'invoice');
    });

    it('calls getInvoiceData with receipt when clicking Download Receipt', async () => {
        getInvoiceDataMock.mockClear();
        renderComponent();
        fireEvent.click(screen.getByRole('img', { hidden: true }));

        fireEvent.click(await screen.findByText(/Download Receipt/i));

        expect(getInvoiceDataMock).toHaveBeenCalledWith(123456, 'receipt');
    });

    it('hides Download Invoice when the row has no invoice', () => {
        mockTransaction.isInvoice = false;
        renderComponent();
        fireEvent.click(screen.getByRole('img', { hidden: true }));

        expect(screen.queryByText(/Download Invoice/i)).not.toBeInTheDocument();
        expect(screen.getByText(/Download Receipt/i)).toBeInTheDocument();
    });
});
