import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import {
    downloadPaymentLinksKybDocument,
    getPaymentLinksKybApplication,
    retryPaymentLinksKybVendorEmail,
    updatePaymentLinksKybApplication,
} from '../../api/paymentLinksKyb';
import usePaymentLinksKybApplication from '../../hooks/paymentLinksKyb/usePaymentLinksKybApplication';
import { PaymentLinksKybDetail, PaymentLinksKybMutationResult } from '../../types/paymentLinksKyb';
import { kybApplication as detail, PAN_DOCUMENT as PAN } from '../fixtures/paymentLinksKyb';

const mocks = vi.hoisted(() => ({ dispatch: vi.fn(), handleDownload: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mocks.dispatch,
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'system_user', id: 7 } } }),
}));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));
vi.mock('@src/hooks/useFileDownloader', () => ({
    default: () => ({ handleDownload: mocks.handleDownload }),
}));
vi.mock('../../api/paymentLinksKyb', () => ({
    downloadPaymentLinksKybDocument: vi.fn(),
    getPaymentLinksKybApplication: vi.fn(),
    retryPaymentLinksKybVendorEmail: vi.fn(),
    updatePaymentLinksKybApplication: vi.fn(),
}));

const USER = { userId: 7, userType: 'system_user' };

const mutation = (
    overrides: Partial<PaymentLinksKybMutationResult> = {}
): PaymentLinksKybMutationResult => ({
    message: 'Application updated',
    application: detail({ status: 'VERIFIED', allowedStatuses: ['REJECTED'] }),
    vendorEmailError: null,
    ...overrides,
});

const deferred = <T>() => {
    let resolve: (value: T) => void = () => {};
    const promise = new Promise<T>(done => {
        resolve = done;
    });
    return { promise, resolve };
};

interface Props {
    credentialId: number | null;
    open: boolean;
}

const renderController = (initialProps: Props = { credentialId: 42, open: true }) => {
    const onChanged = vi.fn();
    const rendered = renderHook(
        (props: Props) => usePaymentLinksKybApplication({ ...props, onChanged }),
        { initialProps }
    );
    return { ...rendered, onChanged };
};

const renderLoaded = async () => {
    const rendered = renderController();
    await waitFor(() => expect(rendered.result.current.application).not.toBeNull());
    return rendered;
};

const toasts = () => mocks.dispatch.mock.calls.map(([action]) => action.payload);

describe('usePaymentLinksKybApplication', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (getPaymentLinksKybApplication as Mock).mockResolvedValue(detail());
    });

    describe('loading', () => {
        it('does not load while the drawer is closed', () => {
            const { result } = renderController({ credentialId: 42, open: false });

            expect(getPaymentLinksKybApplication).not.toHaveBeenCalled();
            expect(result.current.application).toBeNull();
            expect(result.current.isLoading).toBe(false);
        });

        it('does not load before a corporate is chosen', () => {
            renderController({ credentialId: null, open: true });

            expect(getPaymentLinksKybApplication).not.toHaveBeenCalled();
        });

        it('loads the application when the drawer opens', async () => {
            const { result } = renderController();

            expect(result.current.isLoading).toBe(true);
            await waitFor(() => expect(result.current.isLoading).toBe(false));
            expect(getPaymentLinksKybApplication).toHaveBeenCalledWith(USER, 42);
            expect(result.current.application).toEqual(detail());
            expect(result.current.loadFailed).toBe(false);
        });

        it('reports a failed load and loads again on reload', async () => {
            (getPaymentLinksKybApplication as Mock).mockResolvedValueOnce(false);
            const { result } = renderController();
            await waitFor(() => expect(result.current.loadFailed).toBe(true));
            expect(result.current.application).toBeNull();

            await act(async () => {
                await result.current.reload();
            });

            expect(result.current.loadFailed).toBe(false);
            expect(result.current.application).toEqual(detail());
        });

        it('keeps the application on screen while the drawer closes', async () => {
            const { result, rerender } = await renderLoaded();

            rerender({ credentialId: 42, open: false });

            expect(result.current.application).toEqual(detail());
            expect(getPaymentLinksKybApplication).toHaveBeenCalledTimes(1);
        });

        it('loads again every time the drawer opens', async () => {
            const { rerender } = await renderLoaded();

            rerender({ credentialId: 42, open: false });
            rerender({ credentialId: 42, open: true });

            await waitFor(() => expect(getPaymentLinksKybApplication).toHaveBeenCalledTimes(2));
        });

        it("never shows one corporate's application while another one loads", async () => {
            const { result, rerender } = await renderLoaded();
            const next = deferred<PaymentLinksKybDetail>();
            (getPaymentLinksKybApplication as Mock).mockReturnValueOnce(next.promise);

            rerender({ credentialId: 43, open: true });

            expect(result.current.application).toBeNull();
            expect(result.current.isLoading).toBe(true);
            await act(async () => {
                next.resolve(detail({ credentialId: 43, companyName: 'Globex' }));
            });
            expect(result.current.application?.companyName).toBe('Globex');
        });

        it('ignores an answer for a corporate that is no longer selected', async () => {
            const first = deferred<PaymentLinksKybDetail>();
            const second = deferred<PaymentLinksKybDetail>();
            (getPaymentLinksKybApplication as Mock)
                .mockReturnValueOnce(first.promise)
                .mockReturnValueOnce(second.promise);
            const { result, rerender } = renderController();

            rerender({ credentialId: 43, open: true });
            await act(async () => {
                second.resolve(detail({ credentialId: 43, companyName: 'Globex' }));
            });
            await act(async () => {
                first.resolve(detail());
            });

            expect(result.current.application?.companyName).toBe('Globex');
            expect(result.current.isLoading).toBe(false);
        });
    });

    describe('decide', () => {
        it('sends only the status when the application is not being rejected', async () => {
            (updatePaymentLinksKybApplication as Mock).mockResolvedValue(mutation());
            const { result, onChanged } = await renderLoaded();

            let decided = false;
            await act(async () => {
                decided = await result.current.decide('VERIFIED', 'left over text');
            });

            expect(decided).toBe(true);
            expect(updatePaymentLinksKybApplication).toHaveBeenCalledWith(USER, 42, {
                status: 'VERIFIED',
            });
            expect(result.current.application?.status).toBe('VERIFIED');
            expect(onChanged).toHaveBeenCalledTimes(1);
            expect(toasts()).toEqual([{ variant: 'success', description: 'Application updated' }]);
        });

        it('sends the reason when rejecting', async () => {
            (updatePaymentLinksKybApplication as Mock).mockResolvedValue(mutation());
            const { result } = await renderLoaded();

            await act(async () => {
                await result.current.decide('REJECTED', 'The GST certificate is blurred');
            });

            expect(updatePaymentLinksKybApplication).toHaveBeenCalledWith(USER, 42, {
                status: 'REJECTED',
                rejectionReason: 'The GST certificate is blurred',
            });
        });

        it('warns when the status changed but the payment partner email did not go out', async () => {
            (updatePaymentLinksKybApplication as Mock).mockResolvedValue(
                mutation({ vendorEmailError: 'Please retry the email from the application' })
            );
            const { result, onChanged } = await renderLoaded();

            await act(async () => {
                await result.current.decide('UNDER_REVIEW', '');
            });

            expect(onChanged).toHaveBeenCalledTimes(1);
            expect(toasts()).toEqual([
                {
                    variant: 'warning',
                    description: 'Application updated. Please retry the email from the application',
                },
            ]);
        });

        it('leaves the application as it was when the update fails', async () => {
            (updatePaymentLinksKybApplication as Mock).mockResolvedValue(false);
            const { result, onChanged } = await renderLoaded();

            let decided = true;
            await act(async () => {
                decided = await result.current.decide('VERIFIED', '');
            });

            expect(decided).toBe(false);
            expect(result.current.application).toEqual(detail());
            expect(result.current.busyKey).toBeNull();
            expect(onChanged).not.toHaveBeenCalled();
            expect(mocks.dispatch).not.toHaveBeenCalled();
        });

        it('marks the decision as busy while it is saved', async () => {
            const pending = deferred<PaymentLinksKybMutationResult>();
            (updatePaymentLinksKybApplication as Mock).mockReturnValue(pending.promise);
            const { result } = await renderLoaded();

            let decision: Promise<boolean> = Promise.resolve(false);
            act(() => {
                decision = result.current.decide('VERIFIED', '');
            });
            expect(result.current.busyKey).toBe('decision');

            await act(async () => {
                pending.resolve(mutation());
                await decision;
            });
            expect(result.current.busyKey).toBeNull();
        });

        it('does nothing before the application has loaded', async () => {
            const { result } = renderController({ credentialId: 42, open: false });

            let decided = true;
            await act(async () => {
                decided = await result.current.decide('VERIFIED', '');
            });

            expect(decided).toBe(false);
            expect(updatePaymentLinksKybApplication).not.toHaveBeenCalled();
        });
    });

    describe('saveCredentials', () => {
        const KEYS = { keyId: 'key_live_A1b2C3', keySecret: 'secret_D4e5F6' };

        it('saves the keys and confirms it', async () => {
            (updatePaymentLinksKybApplication as Mock).mockResolvedValue(mutation());
            const { result, onChanged } = await renderLoaded();

            let saved = false;
            await act(async () => {
                saved = await result.current.saveCredentials(KEYS);
            });

            expect(saved).toBe(true);
            expect(updatePaymentLinksKybApplication).toHaveBeenCalledWith(USER, 42, KEYS);
            expect(onChanged).toHaveBeenCalledTimes(1);
            expect(toasts()).toEqual([
                { variant: 'success', description: 'The API keys were verified and saved' },
            ]);
        });

        it('reports failure without a success toast', async () => {
            (updatePaymentLinksKybApplication as Mock).mockResolvedValue(false);
            const { result } = await renderLoaded();

            let saved = true;
            await act(async () => {
                saved = await result.current.saveCredentials(KEYS);
            });

            expect(saved).toBe(false);
            expect(mocks.dispatch).not.toHaveBeenCalled();
        });

        it('marks the keys as busy while they are saved', async () => {
            const pending = deferred<PaymentLinksKybMutationResult>();
            (updatePaymentLinksKybApplication as Mock).mockReturnValue(pending.promise);
            const { result } = await renderLoaded();

            let saving: Promise<boolean> = Promise.resolve(false);
            act(() => {
                saving = result.current.saveCredentials(KEYS);
            });
            expect(result.current.busyKey).toBe('credentials');

            await act(async () => {
                pending.resolve(mutation());
                await saving;
            });
            expect(result.current.busyKey).toBeNull();
        });
    });

    describe('retryVendorEmail', () => {
        it('confirms a sent email', async () => {
            (retryPaymentLinksKybVendorEmail as Mock).mockResolvedValue(
                mutation({ message: 'The email was sent to the payment partner' })
            );
            const { result, onChanged } = await renderLoaded();

            let sent = false;
            await act(async () => {
                sent = await result.current.retryVendorEmail();
            });

            expect(sent).toBe(true);
            expect(retryPaymentLinksKybVendorEmail).toHaveBeenCalledWith(USER, 42);
            expect(onChanged).toHaveBeenCalledTimes(1);
            expect(toasts()).toEqual([
                { variant: 'success', description: 'The email was sent to the payment partner' },
            ]);
        });

        it('shows an error and still refreshes the application when the email fails again', async () => {
            const failed = detail({ vendorEmail: { status: false, sentAt: null } });
            (retryPaymentLinksKybVendorEmail as Mock).mockResolvedValue(
                mutation({
                    message: 'The email could not be sent',
                    application: failed,
                    vendorEmailError: 'Please try again in a few minutes',
                })
            );
            const { result, onChanged } = await renderLoaded();

            let sent = true;
            await act(async () => {
                sent = await result.current.retryVendorEmail();
            });

            expect(sent).toBe(false);
            expect(result.current.application?.vendorEmail.status).toBe(false);
            expect(onChanged).toHaveBeenCalledTimes(1);
            expect(toasts()).toEqual([
                {
                    variant: 'error',
                    description: 'The email could not be sent. Please try again in a few minutes',
                },
            ]);
        });

        it('reports a failed request without a toast of its own', async () => {
            (retryPaymentLinksKybVendorEmail as Mock).mockResolvedValue(false);
            const { result } = await renderLoaded();

            let sent = true;
            await act(async () => {
                sent = await result.current.retryVendorEmail();
            });

            expect(sent).toBe(false);
            expect(mocks.dispatch).not.toHaveBeenCalled();
        });
    });

    describe('openDocument', () => {
        const file = new Blob(['%PDF'], { type: 'application/pdf' });
        const createObjectURL = vi.fn(() => 'blob:kyb-document');
        const revokeObjectURL = vi.fn();

        beforeEach(() => {
            Object.defineProperty(URL, 'createObjectURL', {
                value: createObjectURL,
                configurable: true,
                writable: true,
            });
            Object.defineProperty(URL, 'revokeObjectURL', {
                value: revokeObjectURL,
                configurable: true,
                writable: true,
            });
            vi.spyOn(window, 'open').mockReturnValue(null);
        });

        afterEach(() => {
            vi.useRealTimers();
            vi.restoreAllMocks();
        });

        it('downloads the file named after the KYB reference', async () => {
            (downloadPaymentLinksKybDocument as Mock).mockResolvedValue(file);
            const { result } = await renderLoaded();

            await act(async () => {
                await result.current.openDocument(PAN, 'download');
            });

            expect(downloadPaymentLinksKybDocument).toHaveBeenCalledWith(
                USER,
                42,
                'PaymentLink_Pan'
            );
            expect(mocks.handleDownload).toHaveBeenCalledWith(
                file,
                'PLKYB-0042_PaymentLink_Pan',
                'pdf'
            );
            expect(window.open).not.toHaveBeenCalled();
        });

        it('names the download after the corporate when there is no KYB reference yet', async () => {
            (getPaymentLinksKybApplication as Mock).mockResolvedValue(
                detail({ kybReference: null })
            );
            (downloadPaymentLinksKybDocument as Mock).mockResolvedValue(file);
            const { result } = await renderLoaded();

            await act(async () => {
                await result.current.openDocument(PAN, 'download');
            });

            expect(mocks.handleDownload).toHaveBeenCalledWith(file, '42_PaymentLink_Pan', 'pdf');
        });

        it('opens the file in a new tab and releases it a minute later', async () => {
            (downloadPaymentLinksKybDocument as Mock).mockResolvedValue(file);
            const { result } = await renderLoaded();
            vi.useFakeTimers({ toFake: ['setTimeout'] });

            await act(async () => {
                await result.current.openDocument(PAN, 'view');
            });

            expect(createObjectURL).toHaveBeenCalledWith(file);
            expect(window.open).toHaveBeenCalledWith(
                'blob:kyb-document',
                '_blank',
                'noopener,noreferrer'
            );
            expect(mocks.handleDownload).not.toHaveBeenCalled();
            expect(revokeObjectURL).not.toHaveBeenCalled();

            vi.advanceTimersByTime(60000);

            expect(revokeObjectURL).toHaveBeenCalledWith('blob:kyb-document');
        });

        it('marks the document action as busy while the file is fetched', async () => {
            const pending = deferred<Blob>();
            (downloadPaymentLinksKybDocument as Mock).mockReturnValue(pending.promise);
            const { result } = await renderLoaded();

            let opening: Promise<void> = Promise.resolve();
            act(() => {
                opening = result.current.openDocument(PAN, 'view');
            });
            expect(result.current.busyKey).toBe('view:PaymentLink_Pan');

            await act(async () => {
                pending.resolve(file);
                await opening;
            });
            expect(result.current.busyKey).toBeNull();
        });

        it('does nothing more when the file cannot be fetched', async () => {
            (downloadPaymentLinksKybDocument as Mock).mockResolvedValue(false);
            const { result } = await renderLoaded();

            await act(async () => {
                await result.current.openDocument(PAN, 'view');
            });

            expect(window.open).not.toHaveBeenCalled();
            expect(mocks.handleDownload).not.toHaveBeenCalled();
            expect(result.current.busyKey).toBeNull();
        });

        it('does not ask for a document that was never uploaded', async () => {
            const { result } = await renderLoaded();

            await act(async () => {
                await result.current.openDocument({ ...PAN, uploaded: null }, 'download');
            });

            expect(downloadPaymentLinksKybDocument).not.toHaveBeenCalled();
        });
    });
});
