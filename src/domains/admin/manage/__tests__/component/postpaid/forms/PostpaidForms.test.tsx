import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidForms from '../../../../component/postpaid/forms/PostpaidForms';
import useFormMutations from '../../../../hooks/postpaid/useFormMutations';
import usePostpaidForms from '../../../../hooks/postpaid/usePostpaidForms';
import { OnboardingFormRow } from '../../../../types/postpaid/forms';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 1, username: 'postpaid1' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../hooks/postpaid/usePostpaidForms', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useFormMutations', () => ({ default: vi.fn() }));

vi.mock('@components/atomic/GenericTable', () => ({
    default: ({ columns, dataSource, loading, locale }: any) => {
        if (loading) return <div data-testid="table-loading" />;
        if (!dataSource?.length) return <div data-testid="empty-state">{locale?.emptyText}</div>;
        return (
            <div data-testid="generic-table">
                {dataSource.map((row: any) => (
                    <div key={row.id} data-testid={`row-${row.id}`}>
                        {columns.map((col: any) => (
                            <div key={col.key} data-testid={`cell-${col.key}-${row.id}`}>
                                {col.render
                                    ? col.render(row[col.dataIndex], row)
                                    : row[col.dataIndex]}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        );
    },
}));

const rows: OnboardingFormRow[] = [
    {
        id: '5',
        tenantId: 'peko',
        name: 'Peko Postpaid application',
        version: 1,
        status: 'active',
        publishedBy: 'postpaid2',
        createdAt: '2026-11-24T00:00:00.000Z',
        updatedAt: '2026-11-24T00:00:00.000Z',
    },
    {
        id: '6',
        tenantId: 'peko',
        name: 'Peko Postpaid application',
        version: 2,
        status: 'draft',
        publishedBy: null,
        createdAt: '2026-11-24T00:00:00.000Z',
        updatedAt: '2026-11-24T00:00:00.000Z',
    },
];

const create = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    (usePostpaidForms as unknown as Mock).mockReturnValue({
        isLoading: false,
        tableData: rows,
        count: 2,
        refetch: vi.fn(),
    });
    (useFormMutations as unknown as Mock).mockReturnValue({
        create,
        saveDefinition: vi.fn(),
        publish: vi.fn(),
        isCreating: false,
        isSaving: false,
        isPublishing: false,
    });
    create.mockResolvedValue({ id: '7', name: 'New form', version: 1 });
});

describe('PostpaidForms', () => {
    it('lists the versions with their status and publisher', () => {
        render(<PostpaidForms />);

        expect(screen.getAllByText('Peko Postpaid application')).toHaveLength(2);
        expect(screen.getByText('v1')).toBeInTheDocument();
        expect(screen.getByText('v2')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Draft')).toBeInTheDocument();
        expect(screen.getByText('postpaid2')).toBeInTheDocument();
        expect(screen.getByText('2 forms')).toBeInTheDocument();
    });

    it('opens the editor page of a version', () => {
        render(<PostpaidForms />);

        fireEvent.click(screen.getAllByText('Open')[1]);

        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/forms/6');
    });

    it('creates a draft from the modal and opens its page', async () => {
        render(<PostpaidForms />);

        fireEvent.click(screen.getByText('New form'));
        expect(await screen.findByText('New onboarding form')).toBeInTheDocument();
        fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'New form' } });
        fireEvent.click(screen.getByText('Create draft'));

        await vi.waitFor(() => expect(create).toHaveBeenCalledWith('New form', true));
        await vi.waitFor(() =>
            expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/forms/7')
        );
    });

    it('shows the empty state', () => {
        (usePostpaidForms as unknown as Mock).mockReturnValue({
            isLoading: false,
            tableData: [],
            count: 0,
            refetch: vi.fn(),
        });
        render(<PostpaidForms />);

        expect(screen.getByText(/No onboarding forms yet/)).toBeInTheDocument();
    });
});
