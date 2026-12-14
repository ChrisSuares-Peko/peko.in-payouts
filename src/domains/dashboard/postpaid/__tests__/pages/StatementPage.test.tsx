import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import useBilledTo from '../../hooks/useBilledTo';
import usePostpaidStatement from '../../hooks/usePostpaidStatement';
import useStatementPdf from '../../hooks/useStatementPdf';
import StatementPage from '../../pages/StatementPage';
import { PostpaidStatement } from '../../types';
import { installMatchMedia } from '../fixtures/application';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('../../hooks/usePostpaidStatement', () => ({ default: vi.fn() }));
vi.mock('../../hooks/useBilledTo', () => ({ default: vi.fn() }));
vi.mock('../../hooks/useStatementPdf', () => ({ default: vi.fn() }));

const statement: PostpaidStatement = {
    bill: {
        id: '9',
        billMonth: '2026-11',
        periodStart: '2026-11-01',
        periodEnd: '2026-11-30',
        totalAmount: '2383.75',
        paidAmount: '100.00',
        creditCarried: '0.00',
        amountDue: '2283.75',
        dueDate: '2026-12-05',
        status: 'partiallyPaid',
        paidAt: null,
        daysLate: null,
        transactionCount: 2,
        issued: true,
    },
    from: { name: 'Peko Platforms Private Limited', website: 'www.pekoapp.com' },
    billedTo: { name: 'Acme Pvt Ltd', addressLines: [], gstin: null },
    summary: {
        newCharges: '2483.75',
        creditApplied: '100.00',
        paymentsReceived: [{ date: '2026-12-03', amount: '100.00' }],
        adjustments: [
            {
                date: '2026-12-02',
                type: 'refund',
                amount: '50.00',
                credit: true,
                description: null,
            },
        ],
        totalAmount: '2383.75',
        paidAmount: '100.00',
        amountDue: '2283.75',
        creditCarried: '0.00',
    },
    transactions: [
        {
            id: '106',
            type: 'purchase',
            status: 'completed',
            amount: '2373.75',
            balanceAfter: '2373.75',
            createdAt: '2026-11-19T09:17:00.000Z',
            service: 'gift-card',
            serviceLabel: 'gift-card',
            description: 'Amazon gift card',
            referenceId: 'travel:ORD-1',
            billId: '9',
            billMonth: '2026-11',
        },
        {
            id: '107',
            type: 'fee',
            status: 'completed',
            amount: '10.00',
            balanceAfter: '2383.75',
            createdAt: '2026-11-20T09:17:00.000Z',
            service: null,
            serviceLabel: null,
            description: null,
            referenceId: 'postpaid:fee-1',
            billId: '9',
            billMonth: '2026-11',
        },
    ],
    subtotal: '2373.75',
    lateFee: '10.00',
    totalDue: '2283.75',
};

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/postpaid/bills/2026-11/statement']}>
            <Routes>
                <Route path="/postpaid/bills/:billMonth/statement" element={<StatementPage />} />
            </Routes>
        </MemoryRouter>
    );

const download = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    (useStatementPdf as unknown as Mock).mockReturnValue({ download, isDownloading: false });
    (usePostpaidStatement as unknown as Mock).mockReturnValue({
        statement,
        isLoading: false,
        loadFailed: false,
        refetch: vi.fn(),
    });
    (useBilledTo as unknown as Mock).mockReturnValue({
        billedTo: {
            name: 'Acme Private Limited',
            addressLines: ['12 MG Road', 'Bengaluru, Karnataka, 560001'],
            gstin: '29ABCDE1234F1Z5',
        },
        isLoading: false,
    });
});

describe('StatementPage', () => {
    it('renders the statement document with the profile address and the totals', () => {
        renderPage();

        expect(usePostpaidStatement).toHaveBeenCalledWith('2026-11');
        expect(screen.getByText('Monthly statement')).toBeInTheDocument();
        expect(screen.getByText('Peko Platforms Private Limited')).toBeInTheDocument();
        expect(screen.getByText('Acme Private Limited')).toBeInTheDocument();
        expect(screen.getByText('12 MG Road')).toBeInTheDocument();
        expect(screen.getByText('GSTIN 29ABCDE1234F1Z5')).toBeInTheDocument();
        expect(screen.getByText('New charges')).toBeInTheDocument();
        expect(screen.getByText('₹ 2,483.75')).toBeInTheDocument();
        expect(screen.getByText('Credit balance applied')).toBeInTheDocument();
        expect(screen.getByText('Bill total')).toBeInTheDocument();
        expect(screen.getByText('Payment received, 03 Dec 2026')).toBeInTheDocument();
        expect(screen.getAllByText('-₹ 100.00')).toHaveLength(2);
        expect(screen.getByText('Refund, 02 Dec 2026')).toBeInTheDocument();
        expect(screen.getByText('-₹ 50.00')).toBeInTheDocument();
        expect(screen.getByText('Amount due')).toBeInTheDocument();
        expect(screen.getByText('Amazon gift card')).toBeInTheDocument();
        expect(screen.getByText('Fee postpaid:fee-1')).toBeInTheDocument();
        expect(screen.getByText('Subtotal')).toBeInTheDocument();
        expect(screen.getByText('Late fee')).toBeInTheDocument();
        expect(screen.getAllByText('₹ 2,283.75')).toHaveLength(2);
        expect(screen.getByText(/Pay by 05 Dec 2026\./)).toBeInTheDocument();
        expect(screen.queryByText('Credit carried to your next bill')).not.toBeInTheDocument();
    });

    it('says what an advance payment left over for the next bill', () => {
        (usePostpaidStatement as unknown as Mock).mockReturnValue({
            statement: {
                ...statement,
                summary: { ...statement.summary, creditCarried: '5000.00' },
            },
            isLoading: false,
            loadFailed: false,
            refetch: vi.fn(),
        });
        renderPage();

        expect(screen.getByText('Credit carried to your next bill')).toBeInTheDocument();
        expect(screen.getByText('₹ 5,000.00')).toBeInTheDocument();
    });

    it('downloads the statement pdf for the month', () => {
        renderPage();

        fireEvent.click(screen.getByText('Download PDF'));
        expect(useStatementPdf).toHaveBeenCalledWith('2026-11');
        expect(download).toHaveBeenCalled();
    });

    it('offers a retry when the statement cannot be loaded', () => {
        (usePostpaidStatement as unknown as Mock).mockReturnValue({
            statement: null,
            isLoading: false,
            loadFailed: true,
            refetch: vi.fn(),
        });
        renderPage();

        expect(screen.getByText('We couldn’t load this statement')).toBeInTheDocument();
    });
});
