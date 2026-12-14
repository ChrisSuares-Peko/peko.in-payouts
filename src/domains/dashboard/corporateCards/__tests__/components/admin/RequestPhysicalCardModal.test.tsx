import React from 'react';

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, Mock } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { issuePhysicalCardByAdmin } from '../../../api/admin/issueCardApi';
import RequestPhysicalCardModal from '../../../components/admin/RequestPhysicalCardModal';

// â”€â”€ antd stubs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
vi.mock('antd', async () => {
    const actual = await vi.importActual<typeof import('antd')>('antd');
    return {
        ...actual,
        Modal: ({ open, onCancel, children }: any) =>
            open ? (
                <div data-testid="modal">
                    <button type="button" data-testid="modal-close-btn" onClick={onCancel}>
                        Close
                    </button>
                    {children}
                </div>
            ) : null,
        Button: ({ onClick, disabled, children }: any) => (
            <button type="button" onClick={onClick} disabled={disabled}>
                {children}
            </button>
        ),
        Input: ({ value, onChange, placeholder, disabled, maxLength, inputMode }: any) => (
            <input
                value={value ?? ''}
                onChange={onChange}
                placeholder={placeholder}
                disabled={disabled}
                maxLength={maxLength}
                data-inputmode={inputMode}
            />
        ),
        Select: ({ value, onChange, placeholder, options }: any) => (
            <select
                data-testid="state-select"
                value={value ?? ''}
                onChange={e => onChange(e.target.value)}
            >
                <option value="">{placeholder}</option>
                {(options ?? []).map((o: any) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
        ),
        Typography: {
            Title: ({ children }: any) => <div data-testid="typography-title">{children}</div>,
            Text: ({ children }: any) => <span>{children}</span>,
        },
    };
});

// â”€â”€ Ant Design icon stubs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
vi.mock('@ant-design/icons', () => ({
    InfoCircleOutlined: () => <span data-testid="info-icon" />,
    CloseCircleOutlined: () => <span data-testid="close-icon" />,
    CheckOutlined: () => <span data-testid="check-icon" />,
}));

// â”€â”€ Store hooks â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

// ── Quota / purchase / issue API ─────────────────────────────────────────
const hoisted = vi.hoisted(() => ({
    quota: null as any,
    startPurchase: vi.fn(),
}));

vi.mock('../../../hooks/user/useCardQuotaApi', () => ({
    useCardQuotaApi: () => ({ quota: hoisted.quota, isLoading: false }),
}));

vi.mock('../../../hooks/admin/usePhysicalCardPurchase', () => ({
    usePhysicalCardPurchase: () => ({ startPurchase: hoisted.startPurchase, isPreparing: false }),
}));

vi.mock('../../../api/admin/issueCardApi', () => ({
    issuePhysicalCardByAdmin: vi.fn(),
}));

// â”€â”€ API slice â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Keep the real reducer (default export) — the redux store is imported transitively
// via the API config — and stub only the toast action creator.
vi.mock('@src/slices/apiSlice', async importOriginal => ({
    ...(await importOriginal<typeof import('@src/slices/apiSlice')>()),
    showToast: vi.fn(),
}));

// â”€â”€ Internal utility & common modules â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
vi.mock('../../../utils/requestPhysicalCardData', () => ({
    REQUEST_PHYSICAL_CARD_COPY: {
        title: 'Request Physical Card',
        subtitle: 'Review and edit the delivery address before placing the order.',
        nameHelper: 'This name will be the same as your virtual card.',
        freeBanner: '1 free physical card remaining.',
        reviewHeading: 'Review & Confirm',
        reviewSubtitle: 'Please check the details below.',
        dispatchNote: 'Your card will be dispatched within 2 business days.',
        successTitle: 'Card Request Submitted!',
        successMessage: 'Your physical card request has been placed successfully.',
        pendingTitle: 'Card Order Placed',
        pendingMessage: 'The order has been placed and is awaiting confirmation from the issuer.',
    },
}));

vi.mock('@hooks/useIndianStates', () => ({
    default: () => ({
        stateOptions: [
            { label: 'Kerala', value: 'Kerala' },
            { label: 'Karnataka', value: 'Karnataka' },
        ],
        isLoading: false,
    }),
}));

vi.mock('../../../components/common/modalProps', () => ({
    MODAL_CLOSE_ICON: null,
    PineLabsFooter: () => <div data-testid="pine-labs-footer" />,
    ROUNDED_MODAL_CLASSNAMES: {},
}));

vi.mock('../../../components/common/SuccessCheck', () => ({
    default: () => <div data-testid="success-check" />,
}));

// â”€â”€ Test helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const mockDispatch = vi.fn();
const DEFAULT_HOLDER = 'Alice Sharma';

const renderModal = (
    props: Partial<{
        open: boolean;
        onClose: () => void;
        holderName: string;
        cardIssuanceId: string;
        last4: string;
        cardLimit: number;
    }> = {}
) =>
    render(
        <RequestPhysicalCardModal
            open={props.open ?? true}
            onClose={props.onClose ?? vi.fn()}
            holderName={props.holderName ?? DEFAULT_HOLDER}
            cardIssuanceId={props.cardIssuanceId ?? 'card-123'}
            last4={props.last4 ?? '1234'}
            cardLimit={props.cardLimit ?? 5000}
        />
    );

/**
 * Fill all mandatory delivery-address fields so that canProceed becomes true.
 * Input order in the DOM: addr1 [0], addr2 [1], city [2], pin [3], mobile [4].
 */
const fillForm = () => {
    const inputs = screen.getAllByPlaceholderText('Enter');
    fireEvent.change(inputs[0], { target: { value: '123 Main Street' } }); // addr1
    fireEvent.change(inputs[2], { target: { value: 'Mumbai' } }); // city
    fireEvent.change(inputs[3], { target: { value: '400001' } }); // PIN (6 digits)
    fireEvent.change(inputs[4], { target: { value: '9876543210' } }); // mobile (10 digits)
    fireEvent.change(screen.getByTestId('state-select'), { target: { value: 'Kerala' } });
};

// â”€â”€ Setup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// 1 of 2 free physical cards left — ordering is free
const FREE_QUOTA = {
    used: 1,
    included: 2,
    purchased: 0,
    allowed: 2,
    remaining: 1,
    requiresPayment: false,
    unitPrice: 500,
    purchasable: true,
};

const EXPECTED_DELIVERY = {
    nameOnCard: DEFAULT_HOLDER,
    fullName: DEFAULT_HOLDER,
    mobileNumber: '9876543210',
    addressLine1: '123 Main Street',
    city: 'Mumbai',
    state: 'Kerala',
    pinCode: '400001',
};

beforeEach(() => {
    vi.clearAllMocks();
    hoisted.quota = FREE_QUOTA;
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'admin', id: 1 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (showToast as unknown as Mock).mockReturnValue({ type: 'api/showToast', payload: {} });
    (issuePhysicalCardByAdmin as unknown as Mock).mockResolvedValue({ data: { confirmed: true } });
});

// â”€â”€ Test suites â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
describe('RequestPhysicalCardModal', () => {
    // â”€â”€ visibility â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    describe('visibility', () => {
        it('renders nothing when open is false', () => {
            renderModal({ open: false });
            expect(screen.queryByTestId('modal')).toBeNull();
        });

        it('renders the modal container when open is true', () => {
            renderModal();
            expect(screen.getByTestId('modal')).toBeInTheDocument();
        });
    });

    // â”€â”€ form step â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    describe('form step', () => {
        it('renders the modal title', () => {
            renderModal();
            expect(screen.getByText('Request Physical Card')).toBeInTheDocument();
        });

        it('displays holderName in the read-only card details (not an editable input)', () => {
            renderModal({ holderName: 'Bob Tester', last4: '4321', cardLimit: 5000 });
            expect(screen.getByText('Bob Tester')).toBeInTheDocument();
            expect(screen.queryByDisplayValue('Bob Tester')).toBeNull();
            expect(screen.getByText(/\*\*\*\* \*\*\*\* \*\*\*\* 4321/)).toBeInTheDocument();
            expect(screen.getByText('Monthly limit')).toBeInTheDocument();
        });

        it('renders five delivery address input fields', () => {
            renderModal();
            // addr1, addr2, city, pin, mobile all share placeholder "Enter"
            expect(screen.getAllByPlaceholderText('Enter')).toHaveLength(5);
        });

        it('renders the state select dropdown', () => {
            renderModal();
            expect(screen.getByTestId('state-select')).toBeInTheDocument();
        });

        it('renders the remaining physical-card allowance from the plan quota', () => {
            renderModal();
            expect(
                screen.getByText('1 of 2 physical cards remaining on your plan.')
            ).toBeInTheDocument();
        });

        it('renders a Pine Labs footer in the form step', () => {
            renderModal();
            expect(screen.getAllByTestId('pine-labs-footer').length).toBeGreaterThan(0);
        });

        it('"Confirm & order" button is always enabled (no disabled prop on component button)', () => {
            renderModal();
            const btn = screen.getByRole('button', { name: /Confirm & order/i });
            expect(btn).not.toBeDisabled();
        });

        it('"Confirm & order" button is enabled once all required fields are filled', () => {
            renderModal();
            fillForm();
            const btn = screen.getByRole('button', { name: /Confirm & order/i });
            expect(btn).not.toBeDisabled();
        });
    });

    // â”€â”€ address validation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    describe('address validation', () => {
        it('shows an error for an address line 1 that contains a tab character', async () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[0], { target: { value: 'Invalid\tAddress' } });
            await waitFor(() => {
                expect(screen.getByText('Enter a valid address')).toBeInTheDocument();
            });
        });

        it('does not show an error for a valid address line 1', () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[0], { target: { value: '45 Church Road' } });
            expect(screen.queryByText('Enter a valid address')).toBeNull();
        });

        it('shows an error for an invalid address line 2 when filled', async () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[1], { target: { value: 'BadÂ Char' } }); // non-breaking space
            await waitFor(() => {
                expect(screen.getByText('Enter a valid address')).toBeInTheDocument();
            });
        });

        it('"Confirm & order" button is not disabled even when addr1 is invalid (button has no disabled prop)', () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[0], { target: { value: 'Bad\tAddr' } }); // invalid
            fireEvent.change(inputs[2], { target: { value: 'Mumbai' } });
            fireEvent.change(inputs[3], { target: { value: '400001' } });
            fireEvent.change(inputs[4], { target: { value: '9876543210' } });
            fireEvent.change(screen.getByTestId('state-select'), { target: { value: 'Kerala' } });
            expect(screen.getByRole('button', { name: /Confirm & order/i })).not.toBeDisabled();
        });

        it('"Confirm & order" button is not disabled even when PIN is fewer than 6 digits (button has no disabled prop)', () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[0], { target: { value: '123 Main Street' } });
            fireEvent.change(inputs[2], { target: { value: 'Mumbai' } });
            fireEvent.change(inputs[3], { target: { value: '123' } }); // only 3 digits
            fireEvent.change(inputs[4], { target: { value: '9876543210' } });
            fireEvent.change(screen.getByTestId('state-select'), { target: { value: 'Kerala' } });
            expect(screen.getByRole('button', { name: /Confirm & order/i })).not.toBeDisabled();
        });

        it('"Confirm & order" button is not disabled even when mobile is fewer than 10 digits (button has no disabled prop)', () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[0], { target: { value: '123 Main Street' } });
            fireEvent.change(inputs[2], { target: { value: 'Mumbai' } });
            fireEvent.change(inputs[3], { target: { value: '400001' } });
            fireEvent.change(inputs[4], { target: { value: '98765' } }); // only 5 digits
            fireEvent.change(screen.getByTestId('state-select'), { target: { value: 'Kerala' } });
            expect(screen.getByRole('button', { name: /Confirm & order/i })).not.toBeDisabled();
        });
    });

    // â”€â”€ form submission â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    describe('form submission', () => {
        it('places the order with the delivery details when the plan covers the card', async () => {
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(issuePhysicalCardByAdmin).toHaveBeenCalledWith(
                    'admin',
                    1,
                    'card-123',
                    EXPECTED_DELIVERY
                );
            });
            // The success step replaces the old toast
            expect(showToast).not.toHaveBeenCalled();
            expect(hoisted.startPurchase).not.toHaveBeenCalled();
        });

        it('shows the pending step when the issuer has not confirmed the order yet', async () => {
            (issuePhysicalCardByAdmin as unknown as Mock).mockResolvedValue({
                data: { confirmed: false },
            });
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(screen.getByText('Card Order Placed')).toBeInTheDocument();
            });
            expect(screen.queryByText('Card Request Submitted!')).toBeNull();
        });

        it('stays on the form when the order request fails', async () => {
            (issuePhysicalCardByAdmin as unknown as Mock).mockResolvedValue(false);
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => expect(issuePhysicalCardByAdmin).toHaveBeenCalled());
            expect(screen.queryByTestId('success-check')).toBeNull();
            expect(screen.getAllByPlaceholderText('Enter')).toHaveLength(5);
        });

        it('does not place the order while required fields are missing', async () => {
            renderModal();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(screen.getByText('Please enter the address line 1')).toBeInTheDocument();
            });
            expect(issuePhysicalCardByAdmin).not.toHaveBeenCalled();
        });
    });

    // ── plan quota ──────────────────────────────────────────────────────
    describe('plan quota', () => {
        it('starts a paid purchase instead of ordering when the free cards are used up', async () => {
            hoisted.quota = {
                ...FREE_QUOTA,
                used: 2,
                remaining: 0,
                requiresPayment: true,
                purchasable: true,
            };
            renderModal();
            expect(screen.getByText(/You've used all 2 physical cards included/)).toBeInTheDocument();

            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Pay .* & order/i }));
            await waitFor(() => {
                expect(hoisted.startPurchase).toHaveBeenCalledWith({
                    quota: hoisted.quota,
                    cardIssuanceId: 'card-123',
                    holderName: DEFAULT_HOLDER,
                    delivery: EXPECTED_DELIVERY,
                });
            });
            expect(issuePhysicalCardByAdmin).not.toHaveBeenCalled();
        });

        it('blocks ordering when the plan has no cards left and extra cards are not for sale', () => {
            hoisted.quota = {
                ...FREE_QUOTA,
                used: 2,
                remaining: 0,
                requiresPayment: true,
                purchasable: false,
            };
            renderModal();
            expect(screen.getByText(/Upgrade your plan to order more/)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Confirm & order/i })).toBeDisabled();
        });

        it('transitions to the success step and shows the success check icon', async () => {
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(screen.getByTestId('success-check')).toBeInTheDocument();
            });
        });

        it('shows the success title after placing the order', async () => {
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(screen.getByText('Card Request Submitted!')).toBeInTheDocument();
            });
        });

        it('shows the success message after placing the order', async () => {
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(
                    screen.getByText('Your physical card request has been placed successfully.')
                ).toBeInTheDocument();
            });
        });

        it('hides the delivery address form after a successful order', async () => {
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(screen.queryAllByPlaceholderText('Enter')).toHaveLength(0);
            });
        });

        it('shows a Pine Labs footer on the success step', async () => {
            renderModal();
            fillForm();
            fireEvent.click(screen.getByRole('button', { name: /Confirm & order/i }));
            await waitFor(() => {
                expect(screen.getAllByTestId('pine-labs-footer').length).toBeGreaterThan(0);
            });
        });
    });

    // â”€â”€ cancel / close â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    describe('cancel / close', () => {
        it('calls onClose when the Cancel button is clicked', () => {
            const onClose = vi.fn();
            renderModal({ onClose });
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it('calls onClose when the modal close button is triggered', () => {
            const onClose = vi.fn();
            renderModal({ onClose });
            fireEvent.click(screen.getByTestId('modal-close-btn'));
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it('resets addr1 to empty after Cancel is clicked', async () => {
            renderModal();
            const inputs = screen.getAllByPlaceholderText('Enter');
            fireEvent.change(inputs[0], { target: { value: '999 Some Street' } });
            expect(inputs[0]).toHaveValue('999 Some Street');
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
            // Re-query after reset â€” antd remounts Field nodes on resetFields, making prior refs stale
            await waitFor(() => {
                expect(screen.getAllByPlaceholderText('Enter')[0]).toHaveValue('');
            });
        });

        it('resets the state select to empty after Cancel is clicked', async () => {
            renderModal();
            fireEvent.change(screen.getByTestId('state-select'), { target: { value: 'Kerala' } });
            expect(screen.getByTestId('state-select')).toHaveValue('Kerala');
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
            await waitFor(() => {
                expect(screen.getByTestId('state-select')).toHaveValue('');
            });
        });
    });
});
