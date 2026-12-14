import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { createForm, getFormTemplate, publishForm, updateForm } from '../../../api/postpaid/forms';
import useFormMutations from '../../../hooks/postpaid/useFormMutations';
import { OnboardingFormTemplate } from '../../../types/postpaid/forms';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../../api/postpaid/forms', () => ({
    getForms: vi.fn(),
    getFormTemplate: vi.fn(),
    createForm: vi.fn(),
    getForm: vi.fn(),
    updateForm: vi.fn(),
    publishForm: vi.fn(),
}));

const mockDispatch = vi.fn();

const template: OnboardingFormTemplate = {
    name: 'Template',
    fields: [
        { key: 'companyName', section: 'company', type: 'text', label: 'Name', required: true },
    ],
    requiredDocuments: [],
    layout: {
        sections: [{ key: 'company', step: 'business', title: 'Company' }],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (getFormTemplate as unknown as Mock).mockResolvedValue(template);
    (createForm as unknown as Mock).mockResolvedValue({ id: '5', name: 'Form', version: 1 });
    (updateForm as unknown as Mock).mockResolvedValue({ formId: '5', version: 1 });
    (publishForm as unknown as Mock).mockResolvedValue({ approvalId: '3', status: 'pending' });
});

describe('useFormMutations', () => {
    it('creates from the template without the template name', async () => {
        const { result } = renderHook(() => useFormMutations());

        let created: unknown;
        await act(async () => {
            created = await result.current.create('Form', true);
        });

        expect(createForm).toHaveBeenCalledWith('system_user', 9, {
            name: 'Form',
            fields: template.fields,
            requiredDocuments: template.requiredDocuments,
            layout: template.layout,
        });
        expect(created).toEqual({ id: '5', name: 'Form', version: 1 });
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'success' }) })
        );
    });

    it('creates a blank form with one section and no fields', async () => {
        const { result } = renderHook(() => useFormMutations());

        await act(async () => {
            await result.current.create('Blank', false);
        });

        expect(getFormTemplate).not.toHaveBeenCalled();
        expect((createForm as unknown as Mock).mock.calls[0][2]).toMatchObject({
            name: 'Blank',
            fields: [],
            layout: { sections: [{ key: 'company' }] },
        });
    });

    it('saves a definition and publishes', async () => {
        const { result } = renderHook(() => useFormMutations());
        const definition = {
            fields: template.fields,
            requiredDocuments: [],
            layout: template.layout,
        };

        let saved: boolean | undefined;
        let sent: boolean | undefined;
        await act(async () => {
            saved = await result.current.saveDefinition('5', definition);
            sent = await result.current.publish('5');
        });

        expect(saved).toBe(true);
        expect(sent).toBe(true);
        expect(updateForm).toHaveBeenCalledWith('system_user', 9, '5', definition);
        expect(publishForm).toHaveBeenCalledWith('system_user', 9, '5');
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({ description: expect.stringContaining('#3') }),
            })
        );
    });

    it('returns false quietly when the server refuses', async () => {
        (updateForm as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useFormMutations());

        let saved: boolean | undefined;
        await act(async () => {
            saved = await result.current.saveDefinition('5', {
                fields: [],
                requiredDocuments: [],
                layout: template.layout,
            });
        });

        expect(saved).toBe(false);
        expect(mockDispatch).not.toHaveBeenCalled();
    });
});
