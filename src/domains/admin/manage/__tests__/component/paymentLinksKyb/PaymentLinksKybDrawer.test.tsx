import { ComponentProps, ReactNode } from 'react';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { formatCompleteDate } from '@utils/dateFormat';

import PaymentLinksKybDrawer from '../../../component/paymentLinksKyb/PaymentLinksKybDrawer';
import usePaymentLinksKybApplication, {
    PaymentLinksKybApplicationController,
} from '../../../hooks/paymentLinksKyb/usePaymentLinksKybApplication';
import { kybApplication, PAN_DOCUMENT } from '../../fixtures/paymentLinksKyb';

vi.mock('../../../hooks/paymentLinksKyb/usePaymentLinksKybApplication', () => ({
    default: vi.fn(),
}));
vi.mock('@components/atomic/DrawerModal', () => ({
    default: ({
        open,
        handleCancel,
        modalTitle,
        children,
    }: {
        open: boolean;
        handleCancel: () => void;
        modalTitle: string;
        children: ReactNode;
    }) =>
        open ? (
            <div data-testid="drawer">
                <div>{modalTitle}</div>
                <button type="button" onClick={handleCancel}>
                    Close
                </button>
                {children}
            </div>
        ) : null,
}));
vi.mock('@components/atomic/inputs/SelectInput', async () => ({
    default: (await import('../../fixtures/paymentLinksKybStubs')).FormikSelectStub,
}));
vi.mock('@components/molecular/modals/ConfirmationModal', async () => ({
    default: (await import('../../fixtures/paymentLinksKybStubs')).ConfirmationModalStub,
}));

const controller = (
    overrides: Partial<PaymentLinksKybApplicationController> = {}
): PaymentLinksKybApplicationController => ({
    application: kybApplication(),
    isLoading: false,
    loadFailed: false,
    busyKey: null,
    reload: vi.fn(),
    decide: vi.fn().mockResolvedValue(true),
    saveCredentials: vi.fn().mockResolvedValue(true),
    retryVendorEmail: vi.fn().mockResolvedValue(true),
    openDocument: vi.fn(),
    ...overrides,
});

const renderDrawer = (
    overrides: Partial<PaymentLinksKybApplicationController> = {},
    props: Partial<ComponentProps<typeof PaymentLinksKybDrawer>> = {}
) => {
    const value = controller(overrides);
    (usePaymentLinksKybApplication as Mock).mockReturnValue(value);
    const onClose = vi.fn();
    const onChanged = vi.fn();
    render(
        <PaymentLinksKybDrawer
            credentialId={42}
            open
            canUpdate
            onClose={onClose}
            onChanged={onChanged}
            {...props}
        />
    );
    return { ...value, onClose, onChanged };
};

const section = (name: string) => screen.getByRole('region', { name });

describe('PaymentLinksKybDrawer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('loads the chosen corporate while it is open', () => {
        const { onChanged } = renderDrawer();

        expect(usePaymentLinksKybApplication).toHaveBeenCalledWith({
            credentialId: 42,
            open: true,
            onChanged,
        });
        expect(screen.getByText('Business verification')).toBeInTheDocument();
    });

    it('shows a skeleton while the application first loads', () => {
        renderDrawer({ application: null, isLoading: true });

        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });

    it('keeps the application on screen while it refreshes', () => {
        renderDrawer({ isLoading: true });

        expect(document.querySelector('.ant-skeleton')).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Acme Traders' })).toBeInTheDocument();
    });

    it('offers a retry when the application could not be loaded', () => {
        const { reload } = renderDrawer({ application: null, loadFailed: true });

        expect(screen.getByText('We could not load this application')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

        expect(reload).toHaveBeenCalledTimes(1);
    });

    it("shows the corporate's details and status", () => {
        renderDrawer();

        const details = section('Application');
        expect(screen.getByRole('heading', { name: 'Acme Traders' })).toBeInTheDocument();
        expect(screen.getAllByText('Under Review').length).toBeGreaterThan(0);
        expect(within(details).getByText('Jane Doe')).toBeInTheDocument();
        expect(within(details).getByText('Private Limited Company')).toBeInTheDocument();
        expect(within(details).getByText('PLKYB-0042')).toBeInTheDocument();
        expect(
            within(details).getByText(formatCompleteDate('2026-12-01T10:00:00.000Z'))
        ).toBeInTheDocument();
        expect(within(details).getByText('N/A')).toBeInTheDocument();
    });

    it('labels the entity type and shows the onboarding form step by step', () => {
        renderDrawer();

        expect(within(section('Application')).getByText('Entity type')).toBeInTheDocument();
        const form = section('Onboarding form');
        expect(within(form).getByText('Basic Information')).toBeInTheDocument();
        expect(within(form).getByText('Business Details')).toBeInTheDocument();
        expect(within(form).getByText('Bank Details')).toBeInTheDocument();
    });

    it('names a corporate that has no company name', () => {
        renderDrawer({ application: kybApplication({ companyName: null }) });

        expect(screen.getByRole('heading', { name: 'Unnamed corporate' })).toBeInTheDocument();
    });

    it('shows why a rejected application was rejected', () => {
        renderDrawer({
            application: kybApplication({
                status: 'REJECTED',
                allowedStatuses: [],
                rejectionReason: 'The GST certificate is blurred',
            }),
        });

        expect(within(section('Application')).getByText('Rejection reason')).toBeInTheDocument();
        expect(screen.getByText('The GST certificate is blurred')).toBeInTheDocument();
    });

    it('shows the payment partner email only while the application is under review', () => {
        renderDrawer({ application: kybApplication({ status: 'SUBMITTED' }) });

        expect(screen.queryByRole('region', { name: 'Payment partner email' })).toBeNull();
    });

    it('lets an admin with update rights act on every section', () => {
        renderDrawer();

        expect(within(section('Payment partner email')).getByRole('button')).toHaveTextContent(
            'Send again'
        );
        expect(
            within(section('API keys')).getByPlaceholderText('Enter the key ID')
        ).toBeInTheDocument();
        expect(within(section('Decision')).getByLabelText('New status')).toBeInTheDocument();
    });

    it('is read-only without update rights, but still shows the documents', () => {
        const { openDocument } = renderDrawer({}, { canUpdate: false });

        expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull();
        expect(within(section('Payment partner email')).queryByRole('button')).toBeNull();
        expect(within(section('API keys')).queryByRole('textbox')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'View Business PAN' }));

        expect(openDocument).toHaveBeenCalledWith(PAN_DOCUMENT, 'view');
    });

    it('retries the payment partner email through the hook', () => {
        const { retryVendorEmail } = renderDrawer({
            application: kybApplication({ vendorEmail: { status: false, sentAt: null } }),
        });

        fireEvent.click(within(section('Payment partner email')).getByRole('button'));

        expect(retryVendorEmail).toHaveBeenCalledTimes(1);
    });

    it('spins the action in flight and holds the others', () => {
        renderDrawer({ busyKey: 'credentials' });

        expect(within(section('API keys')).getByRole('button')).toHaveClass('ant-btn-loading');
        expect(screen.getByRole('button', { name: 'View Business PAN' })).toBeDisabled();
        expect(within(section('Payment partner email')).getByRole('button')).toBeDisabled();
        expect(within(section('Decision')).getByRole('button')).toBeDisabled();
    });

    it('closes from the drawer', () => {
        const { onClose } = renderDrawer();

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('shows nothing while it is closed', () => {
        renderDrawer({}, { open: false });

        expect(screen.queryByTestId('drawer')).toBeNull();
    });
});
