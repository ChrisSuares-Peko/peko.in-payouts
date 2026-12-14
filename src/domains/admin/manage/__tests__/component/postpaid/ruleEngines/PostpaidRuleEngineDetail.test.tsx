import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { detail, fields } from './ruleEngineFixtures';
import PostpaidRuleEngineDetail from '../../../../component/postpaid/ruleEngines/PostpaidRuleEngineDetail';
import useLinkableFields from '../../../../hooks/postpaid/useLinkableFields';
import usePostpaidRuleEngine from '../../../../hooks/postpaid/usePostpaidRuleEngine';
import useRuleEngineMutations from '../../../../hooks/postpaid/useRuleEngineMutations';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('../../../../hooks/postpaid/usePostpaidRuleEngine', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useLinkableFields', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useRuleEngineMutations', () => ({ default: vi.fn() }));

const refetch = vi.fn();
const mutations = {
    create: vi.fn(),
    saveDraft: vi.fn(),
    publish: vi.fn(),
    runTest: vi.fn(),
    isCreating: false,
    isSaving: false,
    isPublishing: false,
    isTesting: false,
};

const givenEngine = (value: typeof detail | null, pendingApprovalId: string | null = null) =>
    (usePostpaidRuleEngine as unknown as Mock).mockReturnValue({
        detail: value,
        pendingApprovalId,
        isLoading: false,
        loadFailed: value === null,
        refetch,
    });

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/system-user/postpaid/rule-engines/7']}>
            <Routes>
                <Route
                    path="/system-user/postpaid/rule-engines/:id"
                    element={<PostpaidRuleEngineDetail />}
                />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    mutations.saveDraft.mockResolvedValue(true);
    mutations.publish.mockResolvedValue(true);
    (useRuleEngineMutations as unknown as Mock).mockReturnValue(mutations);
    (useLinkableFields as unknown as Mock).mockReturnValue({
        form: { id: '6', name: 'Peko Postpaid application', version: 2, status: 'active' },
        fields,
        isLoading: false,
        refetch: vi.fn(),
    });
    givenEngine(detail);
});

describe('PostpaidRuleEngineDetail', () => {
    it('shows the header, the scorecard and the try-it column side by side', () => {
        renderPage();

        expect(usePostpaidRuleEngine).toHaveBeenCalledWith('7');
        expect(screen.getByText('Default')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Scores the answers to the form “Peko Postpaid application” v2. Not published yet; corporates can’t be scored with it until the first version is approved.'
            )
        ).toBeInTheDocument();
        expect(screen.getByText('scorecard items')).toBeInTheDocument();
        expect(screen.getByText('Items linked to form fields')).toBeInTheDocument();
        expect(screen.queryByText('Test')).not.toBeInTheDocument();
        expect(screen.getByText('Try it')).toBeInTheDocument();
        expect(screen.getByText('Run test')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Legal entity')).toBeInTheDocument();
        expect(screen.getAllByText('Save draft')[0].closest('button')).toBeDisabled();
    });

    it('switches sections from the menu, keeps the edits and saves from the header', async () => {
        renderPage();

        fireEvent.change(screen.getByDisplayValue('Legal entity'), {
            target: { value: 'Entity type' },
        });
        fireEvent.click(screen.getByText('Tiers'));
        expect(await screen.findByDisplayValue('Starter')).toBeInTheDocument();
        expect(screen.getByText(/Unsaved changes\. Save the draft/)).toBeInTheDocument();

        fireEvent.click(screen.getByText('Scorecard'));
        expect(await screen.findByDisplayValue('Entity type')).toBeInTheDocument();

        fireEvent.click(screen.getAllByText('Save draft')[0]);
        await waitFor(() => expect(mutations.saveDraft).toHaveBeenCalledTimes(1));
        expect(mutations.saveDraft.mock.calls[0][0]).toBe('7');
        expect(mutations.saveDraft.mock.calls[0][1].scorecard[0].label).toBe('Entity type');
        await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));
    });

    it('opens the publish checklist from the header and publishes', async () => {
        renderPage();

        fireEvent.click(screen.getAllByText('Send for approval')[0]);
        expect(await screen.findByText('Ready to publish?')).toBeInTheDocument();

        fireEvent.click(screen.getAllByText('Send for approval')[1]);
        await waitFor(() => expect(mutations.publish).toHaveBeenCalledWith('7', false));
    });

    it('locks the editor while a publish is pending and offers a way back when loading fails', () => {
        givenEngine(detail, '3');
        const { unmount } = renderPage();
        expect(screen.getByText('Publish request #3 is waiting for approval')).toBeInTheDocument();
        expect(screen.getAllByText('Save draft')[1].closest('button')).toBeDisabled();
        unmount();

        givenEngine(null);
        renderPage();
        expect(screen.getByText('This rule engine could not be loaded')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Back to list'));
        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/rule-engines');
    });
});
