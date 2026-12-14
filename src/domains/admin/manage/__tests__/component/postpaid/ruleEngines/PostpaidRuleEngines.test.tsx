import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidRuleEngines from '../../../../component/postpaid/ruleEngines/PostpaidRuleEngines';
import usePostpaidRuleEngines from '../../../../hooks/postpaid/usePostpaidRuleEngines';
import useRuleEngineMutations from '../../../../hooks/postpaid/useRuleEngineMutations';
import { RuleEngineRow } from '../../../../types/postpaid/ruleEngines';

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

vi.mock('../../../../hooks/postpaid/usePostpaidRuleEngines', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useRuleEngineMutations', () => ({ default: vi.fn() }));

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

const rows: RuleEngineRow[] = [
    {
        id: '7',
        tenantId: 'peko',
        name: 'Default engine',
        category: null,
        isDefault: true,
        status: 'active',
        version: 1,
        publishedBy: 'postpaid2',
        publishedAt: '2026-11-24T00:00:00.000Z',
        createdAt: '2026-11-24T00:00:00.000Z',
        updatedAt: '2026-11-24T00:00:00.000Z',
    },
    {
        id: '8',
        tenantId: 'peko',
        name: 'Travel engine',
        category: 'travel',
        isDefault: false,
        status: 'draft',
        version: 0,
        publishedBy: null,
        publishedAt: null,
        createdAt: '2026-11-24T00:00:00.000Z',
        updatedAt: '2026-11-24T00:00:00.000Z',
    },
];

const create = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    (usePostpaidRuleEngines as unknown as Mock).mockReturnValue({
        isLoading: false,
        tableData: rows,
        count: 2,
        refetch: vi.fn(),
    });
    (useRuleEngineMutations as unknown as Mock).mockReturnValue({
        create,
        saveDraft: vi.fn(),
        publish: vi.fn(),
        runTest: vi.fn(),
        isCreating: false,
        isSaving: false,
        isPublishing: false,
        isTesting: false,
    });
    create.mockResolvedValue({ id: '9', name: 'New' });
});

describe('PostpaidRuleEngines', () => {
    it('lists the engines with version, status and the default mark', () => {
        render(<PostpaidRuleEngines />);

        expect(screen.getByText('Default engine')).toBeInTheDocument();
        expect(screen.getByText('Travel engine')).toBeInTheDocument();
        expect(screen.getByText('v1')).toBeInTheDocument();
        expect(screen.getByText('Not published')).toBeInTheDocument();
        expect(screen.getByText('Default')).toBeInTheDocument();
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('2 engines')).toBeInTheDocument();
    });

    it('opens the editor page of an engine', () => {
        render(<PostpaidRuleEngines />);

        fireEvent.click(screen.getAllByText('Open')[0]);

        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/rule-engines/7');
    });

    it('creates a draft from the modal and opens its page', async () => {
        render(<PostpaidRuleEngines />);

        fireEvent.click(screen.getByText('New engine'));
        expect(await screen.findByText('New rule engine')).toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText('For example: Default engine'), {
            target: { value: 'New' },
        });
        fireEvent.click(screen.getByText('Create draft'));

        expect(await screen.findByText('New rule engine')).toBeInTheDocument();
        await vi.waitFor(() => expect(create).toHaveBeenCalledWith('New', '', true));
        await vi.waitFor(() =>
            expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/rule-engines/9')
        );
    });

    it('shows the empty state', () => {
        (usePostpaidRuleEngines as unknown as Mock).mockReturnValue({
            isLoading: false,
            tableData: [],
            count: 0,
            refetch: vi.fn(),
        });
        render(<PostpaidRuleEngines />);

        expect(screen.getByText(/No rule engines yet/)).toBeInTheDocument();
    });
});
