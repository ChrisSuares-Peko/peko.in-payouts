import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    deletePostpaidDocument,
    getPostpaidApplication,
    savePostpaidApplication,
    uploadPostpaidDocument,
} from '../../api/postpaidApi';
import useApplicationDocuments from '../../hooks/useApplicationDocuments';
import usePostpaidApplication from '../../hooks/usePostpaidApplication';
import useSaveApplication from '../../hooks/useSaveApplication';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../api/postpaidApi', () => ({
    getPostpaidForm: vi.fn(),
    getPostpaidApplication: vi.fn(),
    savePostpaidApplication: vi.fn(),
    uploadPostpaidDocument: vi.fn(),
    deletePostpaidDocument: vi.fn(),
}));

const mockDispatch = vi.fn();
const application = { id: '5', status: 'draft' };
const slot = { documentType: 'pan', step: 'documents' as const, label: 'PAN', required: true };

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 11 },
                user: { user: { companyName: 'Acme' } },
            },
        })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (getPostpaidApplication as unknown as Mock).mockResolvedValue({ application });
    (savePostpaidApplication as unknown as Mock).mockResolvedValue({ ok: true, application });
    (uploadPostpaidDocument as unknown as Mock).mockResolvedValue({
        id: '9',
        documentType: 'pan',
        originalName: 'pan.pdf',
        status: 'uploaded',
    });
    (deletePostpaidDocument as unknown as Mock).mockResolvedValue(true);
});

describe('usePostpaidApplication', () => {
    it('loads the application for the session corporate', async () => {
        const { result } = renderHook(() => usePostpaidApplication());

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getPostpaidApplication).toHaveBeenCalledWith({ userType: 'corporate', userId: 11 });
        expect(result.current.application).toEqual(application);
    });

    it('flags a failed load', async () => {
        (getPostpaidApplication as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => usePostpaidApplication());

        await waitFor(() => expect(result.current.loadFailed).toBe(true));
    });
});

describe('useSaveApplication', () => {
    it('saves a draft quietly and reports the application', async () => {
        const onSaved = vi.fn();
        const { result } = renderHook(() => useSaveApplication({ onSaved }));

        let saved: unknown;
        await act(async () => {
            saved = await result.current.save({ companyName: 'Acme' }, false);
        });

        expect(savePostpaidApplication).toHaveBeenCalledWith(
            { userType: 'corporate', userId: 11 },
            { answers: { companyName: 'Acme' }, submit: false }
        );
        expect(saved).toEqual(application);
        expect(onSaved).toHaveBeenCalledWith(application, false);
        expect(mockDispatch).not.toHaveBeenCalled();
    });

    it('toasts on submit and keeps server field errors', async () => {
        const { result } = renderHook(() => useSaveApplication());

        await act(async () => {
            await result.current.save({}, true);
        });
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'success' }) })
        );

        (savePostpaidApplication as unknown as Mock).mockResolvedValue({
            ok: false,
            fieldErrors: { companyName: 'Company name is required' },
            documentErrors: { pan: 'PAN is required' },
        });
        let outcome: unknown;
        await act(async () => {
            outcome = await result.current.save({}, true);
        });

        expect(outcome).toBe(false);
        expect(result.current.fieldErrors).toEqual({ companyName: 'Company name is required' });
        expect(result.current.documentErrors).toEqual({ pan: 'PAN is required' });

        act(() => result.current.clearErrors());
        expect(result.current.fieldErrors).toEqual({});
    });
});

describe('useApplicationDocuments', () => {
    it('uploads a file for a slot, toasts and refreshes', async () => {
        const onChanged = vi.fn();
        const { result } = renderHook(() =>
            useApplicationDocuments({ applicationId: '5', onChanged })
        );

        let saved: unknown;
        await act(async () => {
            saved = await result.current.upload(slot, {
                base64: 'AAAA',
                format: 'pdf',
                name: 'pan.pdf',
            });
        });

        expect(uploadPostpaidDocument).toHaveBeenCalledWith(
            { userType: 'corporate', userId: 11 },
            '5',
            'pan',
            { base64: 'AAAA', format: 'pdf', name: 'pan.pdf' }
        );
        expect(saved).toMatchObject({ id: '9' });
        expect(onChanged).toHaveBeenCalledTimes(1);
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({ description: 'pan.pdf uploaded.' }),
            })
        );
        expect(result.current.busy.pan).toBe(false);
    });

    it('removes a file and refreshes, and does nothing without an application', async () => {
        const onChanged = vi.fn();
        const { result } = renderHook(() =>
            useApplicationDocuments({ applicationId: '5', onChanged })
        );

        await act(async () => {
            await result.current.remove(slot, {
                id: '9',
                originalName: 'pan.pdf',
                status: 'uploaded',
            });
        });
        expect(deletePostpaidDocument).toHaveBeenCalledWith(
            { userType: 'corporate', userId: 11 },
            '5',
            '9'
        );
        expect(onChanged).toHaveBeenCalledTimes(1);

        const idle = renderHook(() => useApplicationDocuments({ applicationId: null }));
        let outcome: unknown;
        await act(async () => {
            outcome = await idle.result.current.upload(slot, {
                base64: 'AAAA',
                format: 'pdf',
                name: 'x.pdf',
            });
        });
        expect(outcome).toBe(false);
    });
});
