import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Mock, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getAccountingGoLiveDate } from '../api/accountingPeriod';
import {
    getManualSubscriptionPackages,
    getManualSubscriptionQuote,
    recordManualSubscription,
} from '../api/manualSubscription';
import { getSubscriberLedgerList } from '../api/subscriberLedger';
import RecordSubscription, { OVERPAID_TEXT } from '../pages/RecordSubscription';
import { amountsFromTaxable, amountsFromTotal, discountOf } from '../utils/manualSubscription';

const navigateMock = vi.fn();
const dispatchMock = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../api/manualSubscription', () => ({
    getManualSubscriptionPackages: vi.fn(),
    getManualSubscriptionQuote: vi.fn(),
    recordManualSubscription: vi.fn(),
}));

vi.mock('../api/subscriberLedger', () => ({ getSubscriberLedgerList: vi.fn() }));

vi.mock('../api/accountingPeriod', () => ({ getAccountingGoLiveDate: vi.fn() }));

const stateWith = (update: boolean) => ({
    reducer: {
        auth: { role: 'system_user', id: 7 },
        services: {
            services: {
                data: [
                    {
                        serviceCategory: 'Accounting',
                        hasAccess: true,
                        services: [
                            {
                                category: 'Others',
                                hasAccess: true,
                                services: [
                                    {
                                        service: 'Manual Operations',
                                        hasAccess: true,
                                        view: true,
                                        update,
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        },
    },
});

const TODAY = dayjs().format('YYYY-MM-DD');

const SUBSCRIBERS = {
    subscribers: [
        {
            id: 99,
            credentialId: 99,
            corporateUserId: 9,
            name: 'Acme Traders',
            contactPersonName: null,
            username: '100000333',
            email: 'ops@acme.in',
            partnerName: null,
            planName: 'Peko Free',
            kycStatus: null,
            isActive: true,
            walletBalance: 0,
        },
    ],
    recordsTotal: 1,
    page: 1,
    itemsPerPage: 10,
};

const CATALOGUE = {
    customer: {
        credentialId: 99,
        name: 'Acme Traders',
        username: '100000333',
        email: 'ops@acme.in',
        partnerId: null,
        currentPlan: {
            packageId: 1,
            packageName: 'Peko Free',
            billingType: null,
            subscriptionEndDate: null,
            hasMandate: true,
        },
    },
    packages: [
        {
            id: 5,
            packageName: 'Peko Plus',
            packageType: 'GROUP',
            packagePrices: { monthly: '999.00', annually: '9999.00' },
            discount: { monthly: '0', annually: '0' },
            priorityLevel: 2,
        },
    ],
};

const QUOTE = {
    packageId: 5,
    packageName: 'Peko Plus',
    billingType: 'ANNUALLY',
    quantity: 1,
    startDate: TODAY,
    endDate: '2027-11-09',
    listPrice: 9999,
    planDiscount: 0,
    taxable: 9999,
    taxRate: 18,
    taxRateType: 'PERCENTAGE',
    taxAmount: 1799.82,
    total: 11798.82,
};

const realGetComputedStyle = window.getComputedStyle.bind(window);
beforeAll(() => {
    window.getComputedStyle = ((element: Element) =>
        realGetComputedStyle(element)) as typeof window.getComputedStyle;
    Object.defineProperty(window, 'innerWidth', { value: 1920, writable: true });
});

vi.setConfig({ testTimeout: 20000 });

const renderPage = (update = true) => {
    const state = stateWith(update);
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) => selector(state));
    return render(
        <MemoryRouter initialEntries={['/system-user/accounting/manual-operations/subscription']}>
            <Routes>
                <Route
                    path="/system-user/accounting/manual-operations/subscription"
                    element={<RecordSubscription />}
                />
            </Routes>
        </MemoryRouter>
    );
};

const button = (text: string) => screen.getByText(text).closest('button') as HTMLButtonElement;

const pickCustomerAndPlan = async () => {
    await screen.findByText('Record Subscription & Order Journal');
    await waitFor(() => expect(getSubscriberLedgerList).toHaveBeenCalled());

    fireEvent.mouseDown(screen.getByText('Search by name or user id'));
    fireEvent.click(await screen.findByText('Acme Traders · 100000333'));
    await waitFor(() =>
        expect(getManualSubscriptionPackages).toHaveBeenCalledWith(
            expect.objectContaining({ userId: 7, userType: 'system_user', credentialId: '99' })
        )
    );
    await screen.findByText(/Holds Peko Free/);

    fireEvent.mouseDown(screen.getByText('Pick the plan'));
    fireEvent.click(await screen.findByText('Peko Plus · Monthly ₹ 999.00 / Annually ₹ 9,999.00'));
    await waitFor(() =>
        expect(getManualSubscriptionQuote).toHaveBeenCalledWith(
            expect.objectContaining({
                credentialId: '99',
                packageId: '5',
                billingType: 'ANNUALLY',
                quantity: 1,
                startDate: TODAY,
            })
        )
    );
};

beforeEach(() => {
    vi.clearAllMocks();
    (getSubscriberLedgerList as Mock).mockResolvedValue(SUBSCRIBERS);
    (getManualSubscriptionPackages as Mock).mockResolvedValue(CATALOGUE);
    (getManualSubscriptionQuote as Mock).mockResolvedValue({ ok: true, quote: QUOTE });
    (getAccountingGoLiveDate as Mock).mockResolvedValue({ date: '2026-01-01', configured: true });
    (recordManualSubscription as Mock).mockResolvedValue({
        success: true,
        corporateTxnId: '1799000000000',
        orderId: 41,
        subscriptionId: 9,
        subscriptionStartDate: TODAY,
        subscriptionEndDate: '2027-11-09',
        discount: 0,
    });
});

describe('RecordSubscription', () => {
    it('quotes the plan at today’s rate once the customer, the plan and the periods are known', async () => {
        renderPage();
        await pickCustomerAndPlan();

        expect(await screen.findByText('₹ 11,798.82')).toBeInTheDocument();
        expect(screen.getByText('List Price')).toBeInTheDocument();
        expect(screen.getByText('Plan Discount')).toBeInTheDocument();
        expect(screen.getByText('Quoted Total')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Taxable amount')).toHaveValue('9999.00');
        expect(screen.getByPlaceholderText('Total amount paid')).toHaveValue('11798.82');
        expect(screen.getByLabelText('GST Amount')).toHaveValue('₹ 1,799.82');
        expect(screen.getByLabelText('Discount')).toHaveValue('₹ 0.00');
        expect(screen.getByPlaceholderText('End date')).toHaveValue('2027-11-09');
        expect(screen.getByPlaceholderText('End date')).toBeDisabled();
        expect(screen.getByText(/auto-pay mandate will be cancelled/)).toBeInTheDocument();
        expect(button('Record subscription')).toBeEnabled();
    });

    it('recomputes the taxable amount, the GST and the discount when less was paid, and refuses more than the quote', async () => {
        renderPage();
        await pickCustomerAndPlan();
        await screen.findByText('₹ 11,798.82');

        fireEvent.change(screen.getByPlaceholderText('Total amount paid'), {
            target: { value: '10000' },
        });
        await waitFor(() =>
            expect(screen.getByPlaceholderText('Taxable amount')).toHaveValue('8474.58')
        );
        expect(screen.getByLabelText('GST Amount')).toHaveValue('₹ 1,525.42');
        expect(screen.getByLabelText('Discount')).toHaveValue('₹ 1,524.42');

        fireEvent.change(screen.getByPlaceholderText('Taxable amount'), {
            target: { value: '5000' },
        });
        await waitFor(() =>
            expect(screen.getByPlaceholderText('Total amount paid')).toHaveValue('5900.00')
        );
        expect(screen.getByLabelText('Discount')).toHaveValue('₹ 4,999.00');

        fireEvent.change(screen.getByPlaceholderText('Total amount paid'), {
            target: { value: '12000' },
        });
        expect(await screen.findByText(OVERPAID_TEXT)).toBeInTheDocument();
        expect(button('Record subscription')).toBeDisabled();
    });

    it('records the subscription with what was entered and moves on to the journal', async () => {
        renderPage();
        await pickCustomerAndPlan();
        await screen.findByText('₹ 11,798.82');

        fireEvent.change(screen.getByPlaceholderText('UTR or transfer reference'), {
            target: { value: 'UTR123456' },
        });
        fireEvent.change(screen.getByPlaceholderText('Total amount paid'), {
            target: { value: '10000' },
        });
        await waitFor(() =>
            expect(screen.getByPlaceholderText('Taxable amount')).toHaveValue('8474.58')
        );
        fireEvent.click(button('Record subscription'));

        await waitFor(() =>
            expect(recordManualSubscription).toHaveBeenCalledWith({
                userId: 7,
                userType: 'system_user',
                credentialId: '99',
                packageId: '5',
                billingType: 'ANNUALLY',
                quantity: 1,
                startDate: TODAY,
                paymentDate: TODAY,
                bankReference: 'UTR123456',
                totalAmount: 10000,
                taxableAmount: 8474.58,
            })
        );
        await waitFor(() =>
            expect(navigateMock).toHaveBeenCalledWith(
                '/system-user/accounting/manual-operations/journal/1799000000000?event=transaction'
            )
        );
        expect(dispatchMock).toHaveBeenCalled();
    });

    it('shows why the plan cannot be recorded when the customer already holds it', async () => {
        (getManualSubscriptionQuote as Mock).mockResolvedValue({
            ok: false,
            refused: true,
            reason: 'Acme Traders already holds Peko Plus (Annually) until 09 Nov 2027',
        });
        renderPage();
        await pickCustomerAndPlan();

        expect(
            await screen.findByText(
                'Acme Traders already holds Peko Plus (Annually) until 09 Nov 2027'
            )
        ).toBeInTheDocument();
        expect(button('Record subscription')).toBeDisabled();
    });

    it('warns when the money arrived before the go-live date, and keeps a viewer from recording', async () => {
        (getAccountingGoLiveDate as Mock).mockResolvedValue({
            date: '2099-01-01',
            configured: true,
        });
        renderPage(false);
        await pickCustomerAndPlan();

        expect(
            await screen.findByText(/payment date is before the accounting go-live date/)
        ).toBeInTheDocument();
        expect(button('Record subscription')).toBeDisabled();
    });
});

describe('the amount maths', () => {
    it('carves the GST out of a total and adds it onto a taxable amount at the quoted rate', () => {
        expect(amountsFromTotal(11798.82, 18)).toEqual({
            taxable: 9999,
            gst: 1799.82,
            total: 11798.82,
        });
        expect(amountsFromTaxable(5000, 18)).toEqual({ taxable: 5000, gst: 900, total: 5900 });
        expect(discountOf(9999, 8474.58)).toBe(1524.42);
        expect(discountOf(9999, null)).toBeNull();
    });
});
