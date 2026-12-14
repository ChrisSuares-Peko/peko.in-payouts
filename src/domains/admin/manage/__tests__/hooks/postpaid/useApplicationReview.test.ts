import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    approveApplication,
    assessApplication,
    getDocumentFile,
    requestInfo,
    reviewApplication,
    reviewDocument,
} from '../../../api/postpaid/applications';
import useApplicationReview from '../../../hooks/postpaid/useApplicationReview';
import { AdminApplicationDocument } from '../../../types/postpaid/applications';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../../api/postpaid/applications', () => ({
    getApplications: vi.fn(),
    getApplication: vi.fn(),
    reviewApplication: vi.fn(),
    requestInfo: vi.fn(),
    reviewDocument: vi.fn(),
    getDocumentFile: vi.fn(),
    assessApplication: vi.fn(),
    approveApplication: vi.fn(),
}));

const mockDispatch = vi.fn();
const onChanged = vi.fn();

const document: AdminApplicationDocument = {
    id: '9',
    documentType: 'pan',
    originalName: 'pan.pdf',
    status: 'uploaded',
    remarks: null,
    reviewedBy: null,
    uploadedAt: '2026-11-24T05:40:00.000Z',
    updatedAt: '2026-11-24T05:40:00.000Z',
};

const toastOf = (variant: string) =>
    expect.objectContaining({ payload: expect.objectContaining({ variant }) });

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (reviewApplication as unknown as Mock).mockResolvedValue({
        applicationId: '5',
        status: 'inReview',
    });
    (requestInfo as unknown as Mock).mockResolvedValue({
        applicationId: '5',
        status: 'infoRequested',
    });
    (reviewDocument as unknown as Mock).mockResolvedValue({ ...document, status: 'verified' });
});

afterEach(() => {
    vi.useRealTimers();
});

describe('useApplicationReview', () => {
    it('starts the review, toasts and tells the caller', async () => {
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.startReview('5');
        });

        expect(reviewApplication).toHaveBeenCalledWith('system_user', 9, '5', {
            action: 'startReview',
            remarks: '',
        });
        expect(done).toBe(true);
        expect(mockDispatch).toHaveBeenCalledWith(toastOf('success'));
        expect(onChanged).toHaveBeenCalledTimes(1);
        expect(result.current.isBusy).toBe(false);
    });

    it('rejects with the reason', async () => {
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        await act(async () => {
            await result.current.reject('5', 'Turnover too low');
        });

        expect(reviewApplication).toHaveBeenCalledWith('system_user', 9, '5', {
            action: 'reject',
            remarks: 'Turnover too low',
        });
    });

    it('stays quiet and answers false when the call fails', async () => {
        (reviewApplication as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.startReview('5');
        });

        expect(done).toBe(false);
        expect(mockDispatch).not.toHaveBeenCalled();
        expect(onChanged).not.toHaveBeenCalled();
    });

    it('sends the information requests', async () => {
        const { result } = renderHook(() => useApplicationReview({ onChanged }));
        const values = {
            remarks: 'Need March',
            requests: [{ documentType: 'statements', title: 'March', description: '' }],
        };

        await act(async () => {
            await result.current.requestInfo('5', values);
        });

        expect(requestInfo).toHaveBeenCalledWith('system_user', 9, '5', values);
        expect(onChanged).toHaveBeenCalledTimes(1);
    });

    it('reviews a document with a status-specific toast', async () => {
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        await act(async () => {
            await result.current.reviewDocument('5', '9', 'rejected', 'Blurry');
        });

        expect(reviewDocument).toHaveBeenCalledWith('system_user', 9, '5', '9', {
            status: 'rejected',
            remarks: 'Blurry',
        });
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({ description: 'Document rejected.' }),
            })
        );
    });

    it('opens the decrypted file in a new tab as a blob', async () => {
        vi.useFakeTimers();
        (getDocumentFile as unknown as Mock).mockResolvedValue({
            buffer: { data: [37, 80, 68, 70] },
            type: 'pdf',
        });
        const createObjectURL = vi.fn(() => 'blob:doc');
        const revokeObjectURL = vi.fn();
        const open = vi.fn();
        vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
        vi.stubGlobal('open', open);
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        await act(async () => {
            await result.current.openDocument('5', document);
        });

        expect(getDocumentFile).toHaveBeenCalledWith('system_user', 9, '5', '9');
        expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
        expect(open).toHaveBeenCalledWith('blob:doc', '_blank', 'noopener,noreferrer');
        act(() => {
            vi.runAllTimers();
        });
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:doc');
        expect(onChanged).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });

    it('runs the assessment and toasts the score', async () => {
        (assessApplication as unknown as Mock).mockResolvedValue({
            assessment: { score: 60, decision: 'needsApproval', suggestedLimit: '250000.00' },
        });
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        await act(async () => {
            await result.current.assess('5');
        });

        expect(assessApplication).toHaveBeenCalledWith('system_user', 9, '5');
        expect(mockDispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    description: 'Scored 60: Needs second approval, limit ₹ 2,50,000.00.',
                }),
            })
        );
        expect(onChanged).toHaveBeenCalledTimes(1);
    });

    it('approves and tells whether a second admin is needed', async () => {
        (approveApplication as unknown as Mock)
            .mockResolvedValueOnce({
                applicationStatus: 'approved',
                approvalId: null,
                creditLimit: 50000,
            })
            .mockResolvedValueOnce({
                applicationStatus: 'inReview',
                approvalId: '31',
                creditLimit: 250000,
            });
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        await act(async () => {
            await result.current.approve('5');
            await result.current.approve('5');
        });

        expect(approveApplication).toHaveBeenCalledWith('system_user', 9, '5');
        expect(mockDispatch).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({
                payload: expect.objectContaining({
                    description: 'Approved with a limit of ₹ 50,000.00.',
                }),
            })
        );
        expect(mockDispatch).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                payload: expect.objectContaining({ description: 'Sent for approval #31.' }),
            })
        );
        expect(onChanged).toHaveBeenCalledTimes(2);
    });

    it('toasts an error when the file cannot be read', async () => {
        (getDocumentFile as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useApplicationReview({ onChanged }));

        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.openDocument('5', document);
        });

        expect(done).toBe(false);
        expect(mockDispatch).toHaveBeenCalledWith(toastOf('error'));
    });
});
