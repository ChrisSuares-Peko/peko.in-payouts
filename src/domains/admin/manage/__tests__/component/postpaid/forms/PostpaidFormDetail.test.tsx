import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidFormDetail from '../../../../component/postpaid/forms/PostpaidFormDetail';
import { useActiveFormDefinition } from '../../../../hooks/postpaid/useApprovalSources';
import useFormMutations from '../../../../hooks/postpaid/useFormMutations';
import useFormUsage from '../../../../hooks/postpaid/useFormUsage';
import usePostpaidForm from '../../../../hooks/postpaid/usePostpaidForm';
import { OnboardingFormDetail } from '../../../../types/postpaid/forms';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('../../../../hooks/postpaid/usePostpaidForm', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useFormMutations', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useFormUsage', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useApprovalSources', () => ({
    useActiveFormDefinition: vi.fn(),
}));

const detail: OnboardingFormDetail = {
    id: '6',
    tenantId: 'peko',
    name: 'Peko Postpaid application',
    version: 2,
    status: 'draft',
    publishedBy: null,
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
        },
    ],
    requiredDocuments: [
        { documentType: 'pan', step: 'documents', label: 'Company PAN', required: true },
    ],
    layout: {
        sections: [{ key: 'company', step: 'business', title: 'Company' }],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

const activeDefinition = {
    fields: detail.fields,
    requiredDocuments: [],
    layout: detail.layout,
};

const refetch = vi.fn();
const mutations = {
    create: vi.fn(),
    saveDefinition: vi.fn(),
    publish: vi.fn(),
    isCreating: false,
    isSaving: false,
    isPublishing: false,
};

const givenForm = (value: OnboardingFormDetail | null, pendingApprovalId: string | null = null) =>
    (usePostpaidForm as unknown as Mock).mockReturnValue({
        detail: value,
        pendingApprovalId,
        isLoading: false,
        loadFailed: value === null,
        refetch,
    });

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/system-user/postpaid/forms/6']}>
            <Routes>
                <Route path="/system-user/postpaid/forms/:id" element={<PostpaidFormDetail />} />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    mutations.saveDefinition.mockResolvedValue(true);
    mutations.publish.mockResolvedValue(true);
    (useFormMutations as unknown as Mock).mockReturnValue(mutations);
    (useFormUsage as unknown as Mock).mockReturnValue(new Map());
    (useActiveFormDefinition as unknown as Mock).mockReturnValue({
        definition: activeDefinition,
        version: 1,
        isLoading: false,
    });
    givenForm(detail);
});

describe('PostpaidFormDetail', () => {
    it('shows the header with the version line, the counts and the changes from the live version', () => {
        renderPage();

        expect(usePostpaidForm).toHaveBeenCalledWith('6');
        expect(useFormUsage).toHaveBeenCalledWith('6');
        expect(useActiveFormDefinition).toHaveBeenCalledWith(true);
        expect(screen.getByText('Peko Postpaid application')).toBeInTheDocument();
        expect(screen.getByText('v2')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Based on v1, which corporates see today. They get this version once it’s approved.'
            )
        ).toBeInTheDocument();
        expect(screen.getByText('sections')).toBeInTheDocument();
        expect(screen.getByText('questions')).toBeInTheDocument();
        expect(screen.getByText('documents')).toBeInTheDocument();
        expect(screen.getByText('changes from v1')).toBeInTheDocument();
        expect(screen.getByText('As corporates see it')).toBeInTheDocument();
        expect(screen.getByText('Saved draft')).toBeInTheDocument();
    });

    it('opens on the questions editor and saves the draft from the header', async () => {
        renderPage();

        expect(screen.getByDisplayValue('Company')).toBeInTheDocument();
        expect(screen.getByLabelText('Edit Company name')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Add question'));
        expect(await screen.findByPlaceholderText('Registered company name')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Cancel'));

        fireEvent.change(screen.getByDisplayValue('Company'), { target: { value: 'Business' } });
        fireEvent.click(screen.getAllByText('Save draft')[0]);

        await waitFor(() => expect(mutations.saveDefinition).toHaveBeenCalledTimes(1));
        expect(mutations.saveDefinition.mock.calls[0][0]).toBe('6');
        expect(mutations.saveDefinition.mock.calls[0][1].layout.sections[0].title).toBe('Business');
        await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));
    });

    it('opens the full preview and the publish section', async () => {
        renderPage();

        fireEvent.click(screen.getByText('Preview full form'));
        expect(await screen.findAllByText('As corporates see it')).toHaveLength(2);

        fireEvent.click(screen.getByText('Send for approval'));
        const buttons = await screen.findAllByText('Send for approval');
        expect(buttons).toHaveLength(2);
        fireEvent.click(buttons[1]);
        await waitFor(() => expect(mutations.publish).toHaveBeenCalledWith('6'));
    });

    it('locks a non-draft version and offers a way back when loading fails', () => {
        givenForm({ ...detail, status: 'active', publishedBy: 'postpaid2' });
        const { unmount } = renderPage();
        expect(useActiveFormDefinition).toHaveBeenCalledWith(false);
        expect(screen.getByText('This version is active and read-only')).toBeInTheDocument();
        expect(screen.getAllByText('Save draft')[0].closest('button')).toBeDisabled();
        expect(screen.getByText('Send for approval').closest('button')).toBeDisabled();
        unmount();

        givenForm(null);
        renderPage();
        expect(screen.getByText('This form could not be loaded')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Back to list'));
        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/forms');
    });
});
