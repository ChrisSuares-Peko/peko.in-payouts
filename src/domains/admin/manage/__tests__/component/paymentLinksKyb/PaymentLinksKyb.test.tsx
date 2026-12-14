import { ReactNode } from 'react';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useFindRolesService } from '@utils/findRolesService';

import PaymentLinksKyb from '../../../component/paymentLinksKyb/PaymentLinksKyb';
import usePaymentLinksKybApplications from '../../../hooks/paymentLinksKyb/usePaymentLinksKybApplications';
import { PaymentLinksKybRow } from '../../../types/paymentLinksKyb';
import { kybRow } from '../../fixtures/paymentLinksKyb';

const { SERVICES } = vi.hoisted(() => ({
    SERVICES: [{ serviceCategory: 'Manage', services: [] }],
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { services: { services: { data: SERVICES } } } }),
}));
vi.mock('@utils/findRolesService', () => ({
    useFindRolesService: vi.fn(),
}));
vi.mock('../../../hooks/paymentLinksKyb/usePaymentLinksKybApplications', () => ({
    default: vi.fn(),
}));
vi.mock('../../../component/paymentLinksKyb/PaymentLinksKybDrawer', () => ({
    default: ({
        credentialId,
        open,
        canUpdate,
        onClose,
        onChanged,
    }: {
        credentialId: number | null;
        open: boolean;
        canUpdate: boolean;
        onClose: () => void;
        onChanged: () => void;
    }) => (
        <div
            data-testid="drawer"
            data-credential-id={String(credentialId)}
            data-open={String(open)}
            data-can-update={String(canUpdate)}
        >
            <button type="button" onClick={onClose}>
                close-drawer
            </button>
            <button type="button" onClick={onChanged}>
                drawer-changed
            </button>
        </div>
    ),
}));
vi.mock('@components/atomic/GenericTable', () => ({
    default: ({
        columns,
        dataSource,
        loading,
        locale,
    }: {
        columns: {
            key: string;
            dataIndex?: keyof PaymentLinksKybRow;
            render: (value: unknown, row: PaymentLinksKybRow) => ReactNode;
        }[];
        dataSource: PaymentLinksKybRow[];
        loading: boolean;
        locale: { emptyText: ReactNode };
    }) => {
        if (loading) return <div data-testid="table-loading" />;
        if (!dataSource.length) return <div data-testid="empty-state">{locale.emptyText}</div>;
        return (
            <div>
                {dataSource.map(row => (
                    <div key={row.credentialId} data-testid={`row-${row.credentialId}`}>
                        {columns.map(column => (
                            <div
                                key={column.key}
                                data-testid={`cell-${column.key}-${row.credentialId}`}
                            >
                                {column.render(
                                    column.dataIndex ? row[column.dataIndex] : undefined,
                                    row
                                )}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        );
    },
}));
vi.mock('antd', async () => {
    const actual = await vi.importActual<typeof import('antd')>('antd');
    const Select = ({
        options,
        placeholder,
        disabled,
        value,
        onChange,
    }: {
        options: { value: string; label: string }[];
        placeholder: string;
        disabled: boolean;
        value?: string;
        onChange: (value?: string) => void;
    }) => (
        <select
            aria-label={placeholder}
            disabled={disabled}
            value={value ?? ''}
            onChange={event => onChange(event.target.value || undefined)}
        >
            <option value="">{placeholder}</option>
            {options.map(option => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
    return { ...actual, Select };
});

const SUMMARY = { SUBMITTED: 2, UNDER_REVIEW: 1, VERIFIED: 5 };

const mockList = (overrides: Partial<ReturnType<typeof usePaymentLinksKybApplications>> = {}) => {
    const value = {
        rows: [],
        count: 0,
        isLoading: false,
        loadFailed: false,
        summary: SUMMARY,
        summaryLoading: false,
        reload: vi.fn(),
        refresh: vi.fn(),
        ...overrides,
    };
    (usePaymentLinksKybApplications as Mock).mockReturnValue(value);
    return value;
};

const lastFilters = () => (usePaymentLinksKybApplications as Mock).mock.lastCall?.[0];
const cell = (key: string, credentialId = 42) => screen.getByTestId(`cell-${key}-${credentialId}`);
const drawer = () => screen.getByTestId('drawer');

describe('PaymentLinksKyb', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useFindRolesService as Mock).mockReturnValue({ view: true, update: true });
    });

    it('shows the page header', () => {
        mockList();
        render(<PaymentLinksKyb />);

        expect(screen.getByRole('heading', { name: 'Payment Links KYB' })).toBeInTheDocument();
    });

    describe('permission', () => {
        it('reads the Payment Links KYB permission', () => {
            mockList();
            render(<PaymentLinksKyb />);

            expect(useFindRolesService).toHaveBeenCalledWith(SERVICES, 'Payment Links KYB');
        });

        it.each([
            [{ view: true, update: true }, 'true'],
            [{ view: true, update: false }, 'false'],
            [null, 'false'],
        ])('lets the drawer edit only with update rights (%j)', (service, canUpdate) => {
            (useFindRolesService as Mock).mockReturnValue(service);
            mockList();
            render(<PaymentLinksKyb />);

            expect(drawer()).toHaveAttribute('data-can-update', canUpdate);
        });
    });

    describe('the table', () => {
        it('shows the corporate with its account number and email', () => {
            mockList({ rows: [kybRow()], count: 1 });
            render(<PaymentLinksKyb />);

            expect(cell('corporate')).toHaveTextContent('Acme Traders');
            expect(cell('corporate')).toHaveTextContent('100000726');
            expect(cell('corporate')).toHaveTextContent('jane@acme.test');
        });

        it('falls back to the contact person, then to a placeholder name', () => {
            mockList({
                rows: [
                    kybRow({ companyName: null }),
                    kybRow({ credentialId: 43, companyName: null, contactPersonName: null }),
                ],
                count: 2,
            });
            render(<PaymentLinksKyb />);

            expect(cell('corporate')).toHaveTextContent('Jane Doe');
            expect(cell('corporate', 43)).toHaveTextContent('Unnamed corporate');
        });

        it('shows what is still missing', () => {
            mockList({
                rows: [
                    kybRow({
                        businessTypeLabel: null,
                        kybReference: null,
                        submittedAt: null,
                        status: 'PENDING',
                    }),
                ],
                count: 1,
            });
            render(<PaymentLinksKyb />);

            expect(cell('businessTypeLabel')).toHaveTextContent('Not chosen');
            expect(cell('kybReference')).toHaveTextContent('Not submitted');
            expect(cell('kybReference').querySelector('.ant-typography-copy')).toBeNull();
            expect(cell('credentialsConfigured')).toHaveTextContent('Not added');
            expect(cell('submittedAt')).toHaveTextContent('Not submitted');
        });

        it('shows a submitted application in full', () => {
            mockList({ rows: [kybRow({ credentialsConfigured: true })], count: 1 });
            render(<PaymentLinksKyb />);

            expect(cell('businessTypeLabel')).toHaveTextContent('Private Limited Company');
            expect(cell('status')).toHaveTextContent('Submitted');
            expect(cell('kybReference')).toHaveTextContent('PLKYB-0042');
            expect(cell('kybReference').querySelector('.ant-typography-copy')).not.toBeNull();
            expect(cell('credentialsConfigured')).toHaveTextContent('Configured');
            expect(cell('submittedAt')).toHaveTextContent('December 1, 2026');
        });

        it('warns when the payment partner email of an application under review did not go out', () => {
            mockList({
                rows: [kybRow({ status: 'UNDER_REVIEW', vendorEmailStatus: false })],
                count: 1,
            });
            render(<PaymentLinksKyb />);

            expect(
                within(cell('status')).getByRole('img', { name: 'Vendor email not sent' })
            ).toBeInTheDocument();
        });

        it.each([
            ['UNDER_REVIEW', true],
            ['UNDER_REVIEW', null],
            ['VERIFIED', false],
        ] as const)(
            'does not warn for %s with a partner email status of %s',
            (status, vendorEmailStatus) => {
                mockList({ rows: [kybRow({ status, vendorEmailStatus })], count: 1 });
                render(<PaymentLinksKyb />);

                expect(
                    within(cell('status')).queryByRole('img', { name: 'Vendor email not sent' })
                ).toBeNull();
            }
        );
    });

    describe('the drawer', () => {
        it('opens the application of the row that is reviewed', () => {
            mockList({ rows: [kybRow(), kybRow({ credentialId: 43, companyName: 'Globex' })] });
            render(<PaymentLinksKyb />);

            expect(drawer()).toHaveAttribute('data-open', 'false');
            fireEvent.click(screen.getByRole('button', { name: 'Review Globex' }));

            expect(drawer()).toHaveAttribute('data-open', 'true');
            expect(drawer()).toHaveAttribute('data-credential-id', '43');
        });

        it('names the review action after the corporate id when there is no company name', () => {
            mockList({ rows: [kybRow({ companyName: null })], count: 1 });
            render(<PaymentLinksKyb />);

            expect(screen.getByRole('button', { name: 'Review 42' })).toBeInTheDocument();
        });

        it('keeps the corporate while the drawer closes', () => {
            mockList({ rows: [kybRow()], count: 1 });
            render(<PaymentLinksKyb />);
            fireEvent.click(screen.getByRole('button', { name: 'Review Acme Traders' }));

            fireEvent.click(screen.getByText('close-drawer'));

            expect(drawer()).toHaveAttribute('data-open', 'false');
            expect(drawer()).toHaveAttribute('data-credential-id', '42');
        });

        it('refreshes the list in place when the application changes', () => {
            const { refresh, reload } = mockList({ rows: [kybRow()], count: 1 });
            render(<PaymentLinksKyb />);

            fireEvent.click(screen.getByText('drawer-changed'));

            expect(refresh).toHaveBeenCalledTimes(1);
            expect(reload).not.toHaveBeenCalled();
        });
    });

    describe('empty states', () => {
        it('offers a retry when the list could not be loaded', () => {
            const { reload } = mockList({ loadFailed: true });
            render(<PaymentLinksKyb />);

            expect(screen.getByText('We could not load the applications.')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));

            expect(reload).toHaveBeenCalledTimes(1);
        });

        it('says when no corporate has started yet', () => {
            mockList();
            render(<PaymentLinksKyb />);

            expect(
                screen.getByText('No corporate has started business verification yet.')
            ).toBeInTheDocument();
        });

        it('says when nothing matches the filters', () => {
            mockList();
            render(<PaymentLinksKyb />);

            fireEvent.change(screen.getByLabelText('Filter by status'), {
                target: { value: 'VERIFIED' },
            });

            expect(screen.getByText('No applications match your filters.')).toBeInTheDocument();
        });
    });

    describe('the count', () => {
        it.each([
            [1, '1 application'],
            [25, '25 applications'],
        ])('counts %i as "%s"', (count, text) => {
            mockList({ rows: [kybRow()], count });
            render(<PaymentLinksKyb />);

            expect(screen.getByText(text)).toBeInTheDocument();
        });

        it.each([{ isLoading: true }, { loadFailed: true }])(
            'is hidden while it is not known (%j)',
            state => {
                mockList({ count: 3, ...state });
                render(<PaymentLinksKyb />);

                expect(screen.queryByText('3 applications')).toBeNull();
            }
        );
    });

    describe('filters', () => {
        it('starts on the first page with no filters', () => {
            mockList();
            render(<PaymentLinksKyb />);

            expect(lastFilters()).toEqual({
                searchText: '',
                status: '',
                page: 1,
                itemsPerPage: 10,
            });
        });

        it('searches after the typing settles', async () => {
            mockList();
            render(<PaymentLinksKyb />);

            fireEvent.change(
                screen.getByPlaceholderText('Search by company, account number or KYB reference'),
                { target: { value: 'acme' } }
            );

            await waitFor(() =>
                expect(lastFilters()).toEqual(
                    expect.objectContaining({ searchText: 'acme', page: 1 })
                )
            );
        });

        it('offers the statuses the server counts', () => {
            mockList();
            render(<PaymentLinksKyb />);

            expect(
                within(screen.getByLabelText('Filter by status'))
                    .getAllByRole('option')
                    .map(option => option.textContent)
            ).toEqual(['Filter by status', 'Submitted', 'Under Review', 'Verified']);
        });

        it('cannot filter by status until the summary has loaded', () => {
            mockList({ summary: null });
            render(<PaymentLinksKyb />);

            expect(screen.getByLabelText('Filter by status')).toBeDisabled();
        });

        it('filters by status from the dropdown, back on the first page', () => {
            mockList({ rows: [kybRow()], count: 25 });
            render(<PaymentLinksKyb />);
            fireEvent.click(screen.getByTitle('2'));

            fireEvent.change(screen.getByLabelText('Filter by status'), {
                target: { value: 'SUBMITTED' },
            });

            expect(lastFilters()).toEqual(
                expect.objectContaining({ status: 'SUBMITTED', page: 1 })
            );

            fireEvent.change(screen.getByLabelText('Filter by status'), {
                target: { value: '' },
            });

            expect(lastFilters()).toEqual(expect.objectContaining({ status: '' }));
        });

        it('filters by status from the overview tiles', () => {
            mockList();
            render(<PaymentLinksKyb />);

            fireEvent.click(screen.getByRole('button', { name: /Under Review/ }));

            expect(lastFilters()).toEqual(
                expect.objectContaining({ status: 'UNDER_REVIEW', page: 1 })
            );
        });
    });

    describe('pagination', () => {
        it('is hidden while everything fits on one page', () => {
            mockList({ rows: [kybRow()], count: 10 });
            const { container } = render(<PaymentLinksKyb />);

            expect(container.querySelector('.ant-pagination')).toBeNull();
        });

        it('moves to the chosen page', () => {
            mockList({ rows: [kybRow()], count: 11 });
            render(<PaymentLinksKyb />);

            fireEvent.click(screen.getByTitle('2'));

            expect(lastFilters()).toEqual(expect.objectContaining({ page: 2 }));
        });

        it('moves back to the last page when the current page no longer exists', () => {
            mockList({ rows: [kybRow()], count: 25 });
            const { rerender } = render(<PaymentLinksKyb />);
            fireEvent.click(screen.getByTitle('3'));
            expect(lastFilters()).toEqual(expect.objectContaining({ page: 3 }));

            mockList({ rows: [kybRow()], count: 12 });
            rerender(<PaymentLinksKyb />);

            expect(lastFilters()).toEqual(expect.objectContaining({ page: 2 }));
        });

        it.each([{ isLoading: true }, { loadFailed: true }])(
            'stays on the page while the count is not known (%j)',
            state => {
                mockList({ rows: [kybRow()], count: 25 });
                const { rerender } = render(<PaymentLinksKyb />);
                fireEvent.click(screen.getByTitle('3'));

                mockList({ rows: [], count: 0, ...state });
                rerender(<PaymentLinksKyb />);

                expect(lastFilters()).toEqual(expect.objectContaining({ page: 3 }));
            }
        );
    });
});
