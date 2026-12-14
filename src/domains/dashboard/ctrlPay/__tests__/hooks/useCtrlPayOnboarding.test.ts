import { act, renderHook, waitFor } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import * as onboardingApi from '../../api/onboardingApi';
import { useCtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { redirectTo } from '../../utils/redirect';
import { onboardingStatus } from '../fixtures';

vi.mock('@src/hooks/store', () => ({ useAppDispatch: vi.fn() }));
vi.mock('../../utils/redirect', () => ({ redirectTo: vi.fn() }));
vi.mock('../../api/onboardingApi', () => ({
    getOnboardingStatus: vi.fn(),
    startCtrlPaySignIn: vi.fn(),
    uploadDocument: vi.fn(),
}));

const AUTHORIZE_URL = 'https://ctrlpay.example/authorize?state=abc';

const showPage = (persisted: boolean) => {
    const event = new Event('pageshow') as PageTransitionEvent;
    Object.defineProperty(event, 'persisted', { value: persisted });
    act(() => {
        window.dispatchEvent(event);
    });
};

const signInAndLeave = async () => {
    const hook = renderHook(() => useCtrlPayOnboarding());
    await waitFor(() => expect(hook.result.current.status).not.toBeNull());
    await act(async () => {
        await hook.result.current.actions.signIn();
    });
    expect(redirectTo).toHaveBeenCalledWith(AUTHORIZE_URL);
    expect(hook.result.current.isSaving).toBe(true);
    return hook;
};

describe('useCtrlPayOnboarding sign-in', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as unknown as Mock).mockReturnValue(vi.fn());
        (onboardingApi.getOnboardingStatus as Mock).mockResolvedValue(onboardingStatus(null));
        (onboardingApi.startCtrlPaySignIn as Mock).mockResolvedValue({
            authorizeUrl: AUTHORIZE_URL,
        });
    });

    it('stops loading and re-reads the status when the browser restores the page on Back', async () => {
        const { result } = await signInAndLeave();
        const statusReads = (onboardingApi.getOnboardingStatus as Mock).mock.calls.length;

        showPage(true);

        expect(result.current.isSaving).toBe(false);
        await waitFor(() =>
            expect(onboardingApi.getOnboardingStatus).toHaveBeenCalledTimes(statusReads + 1)
        );
    });

    it('keeps loading on an ordinary page show while the redirect is still under way', async () => {
        const { result } = await signInAndLeave();

        showPage(false);

        expect(result.current.isSaving).toBe(true);
    });
});

describe('useCtrlPayOnboarding document upload', () => {
    const dispatch = vi.fn();

    const pdfOfSize = (name: string, size: number) => {
        const file = new File(['%PDF-1.7'], name, { type: 'application/pdf' });
        Object.defineProperty(file, 'size', { value: size });
        return file;
    };

    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
        (onboardingApi.getOnboardingStatus as Mock).mockResolvedValue(
            onboardingStatus('CKYC_BULK_PENDING')
        );
        (onboardingApi.uploadDocument as Mock).mockResolvedValue({ fileName: 'uploaded' });
    });

    it('sends a combined people KYC PDF over 5 MB, and still holds other documents to 5 MB', async () => {
        const { result } = renderHook(() => useCtrlPayOnboarding());
        await waitFor(() => expect(result.current.status).not.toBeNull());
        let uploaded: boolean | undefined;

        await act(async () => {
            uploaded = await result.current.actions.uploadDocument(
                'KYC_OF_BENEFICIAL_OWNER_MANAGERS_OFFICERS',
                pdfOfSize('beneficial-owners-kyc.pdf', 12 * 1024 * 1024)
            );
        });
        expect(uploaded).toBe(true);
        expect(onboardingApi.uploadDocument).toHaveBeenCalledWith({
            fileName: 'KYC_OF_BENEFICIAL_OWNER_MANAGERS_OFFICERS',
            contentType: 'application/pdf',
            data: 'JVBERi0xLjc=',
            originalName: 'beneficial-owners-kyc.pdf',
        });

        await act(async () => {
            uploaded = await result.current.actions.uploadDocument(
                'CERTIFICATE_OF_INCORPORATION',
                pdfOfSize('incorporation.pdf', 12 * 1024 * 1024)
            );
        });
        expect(uploaded).toBe(false);
        expect(onboardingApi.uploadDocument).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(
            showToast({ variant: 'error', description: 'Files must be 5 MB or smaller.' })
        );
    });
});
