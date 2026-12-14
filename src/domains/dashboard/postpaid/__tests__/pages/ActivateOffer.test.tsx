import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import useActivatePostpaid from '../../hooks/useActivatePostpaid';
import usePostpaidOffer from '../../hooks/usePostpaidOffer';
import ActivateOffer from '../../pages/ActivateOffer';
import { PostpaidOffer } from '../../types';
import { installMatchMedia } from '../fixtures/application';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

const mockAuth = {
    role: 'corporate',
    id: 11,
    username: 'PEKO0042',
    subCorporateId: 0 as number | null,
};

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) => selector({ reducer: { auth: mockAuth } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../hooks/usePostpaidOffer', () => ({ default: vi.fn() }));
vi.mock('../../hooks/useActivatePostpaid', () => ({ default: vi.fn() }));

const offer: PostpaidOffer = {
    applicationId: '5',
    reference: 'PPA-5',
    creditLimit: '50000.00',
    paymentDays: 20,
    billingDay: 2,
    firstBillOn: '2027-01-02',
    retryDays: [1, 3],
    eligibleServices: ['gift-card'],
    paymentMethods: ['autopay', 'bankTransfer'],
    fees: { lateFee: '250.00', graceDays: 7 },
    company: 'Acme',
    signatory: { name: 'Ananya Rao', designation: 'Director' },
    agreement: {
        fileName: 'Peko Postpaid agreement.pdf',
        url: 'https://cdn.peko.one/postpaid/agreement-v3.pdf',
    },
    paymentMethod: null,
    acceptedAt: null,
};

const activate = vi.fn();

const givenOffer = (value: PostpaidOffer | null, account: unknown = null) =>
    (usePostpaidOffer as unknown as Mock).mockReturnValue({
        offer: value,
        account,
        isLoading: false,
        loadFailed: value === null,
        refetch: vi.fn(),
    });

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/postpaid/activate']}>
            <Routes>
                <Route path="/postpaid/activate" element={<ActivateOffer />} />
                <Route path="/postpaid/application" element={<p>status page</p>} />
                <Route path="/postpaid/dashboard" element={<p>home page</p>} />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    activate.mockResolvedValue(true);
    (useActivatePostpaid as unknown as Mock).mockReturnValue({ activate, isActivating: false });
    givenOffer(offer);
});

describe('ActivateOffer', () => {
    it('shows the offer and the agreement, with no payment method to choose', () => {
        renderPage();

        expect(screen.getByText('Activate Peko Postpaid')).toBeInTheDocument();
        expect(screen.getByText('₹ 50,000.00')).toBeInTheDocument();
        expect(
            screen.getByText(
                'One bill a month, on the 2nd if you activate today. First bill on 02 Jan 2027'
            )
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Pay within 20 days of each bill, or the Monday after when that day falls on a weekend'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('We retry 1 and 3 days later')).not.toBeInTheDocument();
        expect(
            screen.getByText(
                '₹ 250.00 when a bill is still unpaid 7 days after its due date, added to the next bill'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('Autopay from a card mandate')).not.toBeInTheDocument();
        expect(
            screen.queryByText('Bank transfer with a payment reference')
        ).not.toBeInTheDocument();
        expect(screen.getByText('Ananya Rao (Director) signs for Acme.')).toBeInTheDocument();
        expect(screen.getByText('Sign and activate').closest('button')).toBeDisabled();
    });

    it('keeps activation shut until the agreement is published and for a sub-user', () => {
        givenOffer({ ...offer, agreement: { ...offer.agreement, url: null } });
        const { unmount } = render(
            <MemoryRouter>
                <ActivateOffer />
            </MemoryRouter>
        );
        expect(screen.getByText('The agreement isn’t published yet')).toBeInTheDocument();
        expect(screen.getByText('Not published yet')).toBeInTheDocument();
        fireEvent.click(screen.getByText('I have read the agreement and agree to its terms.'));
        expect(screen.getByText('Sign and activate').closest('button')).toBeDisabled();
        unmount();

        mockAuth.subCorporateId = 3;
        givenOffer(offer);
        render(
            <MemoryRouter>
                <ActivateOffer />
            </MemoryRouter>
        );
        expect(
            screen.getByText('Only the account owner can activate Postpaid')
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('I have read the agreement and agree to its terms.'));
        expect(screen.getByText('Sign and activate').closest('button')).toBeDisabled();
        mockAuth.subCorporateId = 0;
    });

    it('activates by bank transfer once the agreement is accepted', async () => {
        renderPage();

        fireEvent.click(screen.getByText('I have read the agreement and agree to its terms.'));
        const button = screen.getByText('Sign and activate').closest('button') as HTMLButtonElement;
        expect(button).toBeEnabled();

        fireEvent.click(button);

        expect(activate).toHaveBeenCalledWith('5', 'bankTransfer');
    });

    it('sends an already active corporate to the Postpaid home and explains a missing offer', () => {
        givenOffer(offer, {
            id: '77',
            status: 'active',
            creditLimit: '50000.00',
            autopayEnabled: false,
        });
        const { unmount } = renderPage();
        expect(screen.getByText('home page')).toBeInTheDocument();
        unmount();

        givenOffer(null);
        renderPage();
        expect(screen.getByText('There is no offer to activate yet')).toBeInTheDocument();
    });
});
