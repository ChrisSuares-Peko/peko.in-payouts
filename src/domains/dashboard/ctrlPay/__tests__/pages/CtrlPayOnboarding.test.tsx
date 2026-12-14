import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { CtrlPayRequestError } from '../../api/errors';
import * as onboardingApi from '../../api/onboardingApi';
import * as walletApi from '../../api/walletApi';
import CtrlPay from '../../pages/CtrlPay';
import { OnboardingStatus } from '../../types/onboarding';
import { CTRLPAY_APP_LINKS, CTRLPAY_SIGN_IN_REQUIRED_EVENT } from '../../utils/constants';
import { redirectTo } from '../../utils/redirect';
import {
    BUSINESS,
    apiTransaction,
    checklistDocument,
    companyChecklist,
    onboardingStatus,
    walletOverview,
} from '../fixtures';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));
vi.mock('../../utils/redirect', () => ({ redirectTo: vi.fn() }));
vi.mock('../../api/onboardingApi', () => ({
    getOnboardingStatus: vi.fn(),
    startCtrlPaySignIn: vi.fn(),
    completeCtrlPaySignIn: vi.fn(),
    disconnectCtrlPay: vi.fn(),
    getConsent: vi.fn(),
    checkConsent: vi.fn(),
    recordConsent: vi.fn(),
    searchPan: vi.fn(),
    submitConstitution: vi.fn(),
    sendCkycOtp: vi.fn(),
    resendCkycOtp: vi.fn(),
    verifyCkycOtp: vi.fn(),
    getDocuments: vi.fn(),
    uploadDocument: vi.fn(),
    withdrawDocument: vi.fn(),
    getDocumentFile: vi.fn(),
    submitApplication: vi.fn(),
    sendPhoneOtp: vi.fn(),
    verifyPhoneOtp: vi.fn(),
    enterDashboard: vi.fn(),
    acceptWalletInvite: vi.fn(),
    declineWalletInvite: vi.fn(),
}));
vi.mock('../../api/walletApi', () => ({
    fetchWalletOverview: vi.fn(),
    fetchVirtualAccount: vi.fn(),
    fetchSenderAccounts: vi.fn(),
    createSenderAccount: vi.fn(),
    deleteSenderAccount: vi.fn(),
    fetchTransactionPage: vi.fn(),
    fetchAllTransactions: vi.fn(),
    fetchStatement: vi.fn(),
    fetchCompanyProfile: vi.fn(),
    fetchTransactionMethods: vi.fn(),
}));

const api = vi.mocked(onboardingApi);
const dispatch = vi.fn();

const CONSENT = {
    masterName: 'CST20260101EXMP',
    text: 'I consent to the use of my KYC records by **Mswipe Technologies Private Limited**.<br/>[Terms and Conditions](https://www.ctrlpay.biz/user-terms-and-conditions)',
    forceReConsent: false,
};

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/ctrlpay']}>
            <CtrlPay />
        </MemoryRouter>
    );

const showStatus = (value: OnboardingStatus) => api.getOnboardingStatus.mockResolvedValue(value);

const clickWhenEnabled = async (name: string, scope: HTMLElement = document.body) => {
    const button = await within(scope).findByRole('button', { name });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
};

const enterCode = async (code: string) => {
    fireEvent.input(await screen.findByLabelText('OTP Input 1'), { target: { value: code } });
};

const toast = (variant: 'success' | 'error' | 'info', description: string) =>
    showToast({ variant, description });

beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
    api.getConsent.mockResolvedValue(CONSENT);
    api.checkConsent.mockResolvedValue({ required: false, consent: null });
    vi.mocked(walletApi.fetchWalletOverview).mockResolvedValue(walletOverview());
    vi.mocked(walletApi.fetchAllTransactions).mockResolvedValue([apiTransaction()]);
    vi.mocked(walletApi.fetchTransactionPage).mockResolvedValue({
        total: 1,
        rows: [apiTransaction()],
    });
});

describe('CTRLPay onboarding: sign-in', () => {
    it('sends a business that has not signed in to the CTRLPay sign-in page', async () => {
        showStatus(onboardingStatus(null));
        api.startCtrlPaySignIn.mockResolvedValue({
            authorizeUrl: 'https://auth.ctrlpay.example/oauth2/authorize?state=s',
        });
        renderPage();

        expect(
            await screen.findByText('One company wallet. Every UPI QR. Full control.')
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Get the CTRLPay app on Google Play' })
        ).toHaveAttribute('href', CTRLPAY_APP_LINKS.playStore);
        fireEvent.click(screen.getByRole('button', { name: 'Get Started' }));

        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('You will now sign in to CTRLPay');
        expect(dialog).toHaveTextContent('Why sign in?');
        expect(dialog).toHaveTextContent('Peko never sees your CTRLPay password');
        expect(dialog).toHaveTextContent('What happens next');
        expect(dialog).toHaveTextContent('with the same email as your Peko account');
        expect(api.startCtrlPaySignIn).not.toHaveBeenCalled();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Continue to CTRLPay' }));

        await waitFor(() =>
            expect(redirectTo).toHaveBeenCalledWith(
                'https://auth.ctrlpay.example/oauth2/authorize?state=s'
            )
        );
    });

    it('stays on the page when the business backs out of the sign-in explanation', async () => {
        showStatus(onboardingStatus(null));
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Get Started' }));
        fireEvent.click(
            within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' })
        );

        expect(api.startCtrlPaySignIn).not.toHaveBeenCalled();
        expect(redirectTo).not.toHaveBeenCalled();
        expect(
            screen.getByText('One company wallet. Every UPI QR. Full control.')
        ).toBeInTheDocument();
    });

    it('signs in again straight away when the CTRLPay session has ended', async () => {
        showStatus(onboardingStatus(null, { reconnectRequired: true }));
        api.startCtrlPaySignIn.mockResolvedValue({
            authorizeUrl: 'https://auth.ctrlpay.example/oauth2/authorize?state=r',
        });
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Sign in to CTRLPay' }));

        await waitFor(() =>
            expect(redirectTo).toHaveBeenCalledWith(
                'https://auth.ctrlpay.example/oauth2/authorize?state=r'
            )
        );
        expect(screen.queryByText('You will now sign in to CTRLPay')).not.toBeInTheDocument();
    });

    it('returns a signed-in business to its step from the overview, without the explanation', async () => {
        showStatus(onboardingStatus('CONSENT_RECORDED'));
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Go Back' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Get Started' }));

        expect(await screen.findByText('Verify your business')).toBeInTheDocument();
        expect(screen.queryByText('You will now sign in to CTRLPay')).not.toBeInTheDocument();
        expect(api.startCtrlPaySignIn).not.toHaveBeenCalled();
    });

    it('asks for a fresh sign-in when the CTRLPay session has ended', async () => {
        showStatus(onboardingStatus(null, { reconnectRequired: true }));
        renderPage();

        expect(
            await screen.findByText(
                'Your CTRLPay sign-in has ended. Sign in again to pick up where you left off.'
            )
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sign in to CTRLPay' })).toBeInTheDocument();
    });

    it('re-reads the status when CTRLPay asks for a new sign-in', async () => {
        showStatus(onboardingStatus('CONSENT_RECORDED'));
        renderPage();
        expect(await screen.findByText('Verify your business')).toBeInTheDocument();

        showStatus(onboardingStatus(null, { reconnectRequired: true }));
        act(() => {
            window.dispatchEvent(new Event(CTRLPAY_SIGN_IN_REQUIRED_EVENT));
        });

        expect(
            await screen.findByRole('button', { name: 'Sign in to CTRLPay' })
        ).toBeInTheDocument();
    });
});

describe('CTRLPay onboarding: verify PAN', () => {
    it('searches the PAN with the mobile number, keeping recorded consent locked', async () => {
        showStatus(onboardingStatus('CONSENT_RECORDED'));
        api.searchPan.mockResolvedValue({ status: 'CKYC_BULK_PENDING' });
        renderPage();

        expect(await screen.findByText('milind@vantalogistics.in')).toBeInTheDocument();
        expect(await screen.findByText('Mswipe Technologies Private Limited')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Terms and Conditions' })).toHaveAttribute(
            'rel',
            'noopener noreferrer'
        );
        expect(screen.getByDisplayValue('9820012345')).toBeInTheDocument();
        expect(screen.getByRole('checkbox')).toBeChecked();
        expect(screen.getByRole('checkbox')).toBeDisabled();

        fireEvent.change(screen.getByPlaceholderText('AAACV1234K'), {
            target: { value: 'aafcv4821k' },
        });
        await clickWhenEnabled('Proceed');

        await waitFor(() => expect(api.searchPan).toHaveBeenCalledWith('AAFCV4821K', '9820012345'));
        expect(api.recordConsent).not.toHaveBeenCalled();
    });

    it('shows an inline error for an individual PAN when Proceed is clicked, and searches nothing', async () => {
        showStatus(onboardingStatus('CONSENT_RECORDED'));
        api.searchPan.mockResolvedValue({ status: 'CKYC_BULK_PENDING' });
        renderPage();

        const panInput = await screen.findByPlaceholderText('AAACV1234K');
        fireEvent.change(panInput, { target: { value: 'abcpe1234f' } });
        fireEvent.click(screen.getByRole('button', { name: 'Proceed' }));

        expect(
            await screen.findByText(
                'Individual PANs are not accepted. Please enter the business PAN'
            )
        ).toBeInTheDocument();
        expect(api.searchPan).not.toHaveBeenCalled();

        fireEvent.change(panInput, { target: { value: 'AAFCV4821K' } });
        await waitFor(() =>
            expect(
                screen.queryByText(
                    'Individual PANs are not accepted. Please enter the business PAN'
                )
            ).not.toBeInTheDocument()
        );
        fireEvent.click(screen.getByRole('button', { name: 'Proceed' }));

        await waitFor(() => expect(api.searchPan).toHaveBeenCalledWith('AAFCV4821K', '9820012345'));
    });

    it('records the consent before the first search', async () => {
        showStatus(onboardingStatus('EMAIL_ID_VERIFIED'));
        api.getConsent.mockResolvedValue({ ...CONSENT, forceReConsent: true });
        api.recordConsent.mockResolvedValue({ recorded: true });
        api.searchPan.mockResolvedValue({ status: 'CKYC_BULK_PENDING', searchLimitReached: true });
        renderPage();

        fireEvent.change(await screen.findByPlaceholderText('AAACV1234K'), {
            target: { value: 'AAFCV4821K' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Proceed' }));
        expect(
            await screen.findByText('Please accept the consent to continue')
        ).toBeInTheDocument();
        expect(api.searchPan).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('checkbox'));
        await clickWhenEnabled('Proceed');

        await waitFor(() => expect(api.searchPan).toHaveBeenCalled());
        expect(api.recordConsent).toHaveBeenCalledWith('CST20260101EXMP');
        expect(api.recordConsent.mock.invocationCallOrder[0]).toBeLessThan(
            api.searchPan.mock.invocationCallOrder[0]
        );
        expect(dispatch).toHaveBeenCalledWith(
            toast('info', 'The PAN search limit was reached. Upload your documents to continue.')
        );
    });

    it('signs out of CTRLPay to use a different account', async () => {
        showStatus(onboardingStatus('CONSENT_RECORDED'));
        api.disconnectCtrlPay.mockResolvedValue({ connected: false });
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Use a different account' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

        await waitFor(() => expect(api.disconnectCtrlPay).toHaveBeenCalled());
    });

    it('offers a retry when the consent text cannot be loaded', async () => {
        showStatus(onboardingStatus('CONSENT_RECORDED'));
        api.getConsent.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(CONSENT);
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

        expect(await screen.findByPlaceholderText('AAACV1234K')).toBeInTheDocument();
    });
});

describe('CTRLPay onboarding: business type', () => {
    const awaitingType = (constitutionChoices: { code: string; description: string }[]) => {
        const pending = onboardingStatus('CONSTITUTION_TYPE_PENDING');
        return onboardingStatus('CONSTITUTION_TYPE_PENDING', {
            application: {
                ...pending.application!,
                customerName: null,
                constitutionCode: null,
                constitutionDescription: null,
                constitutionChoices,
            },
        });
    };

    it('asks a business CTRLPay could not classify to pick its type, and sends the choice', async () => {
        showStatus(
            awaitingType([
                { code: 'D', description: 'Private Limited Company' },
                { code: 'E', description: 'Public Limited Company' },
                { code: 'N', description: 'Section 8 (Companies Act, 2013)' },
            ])
        );
        api.submitConstitution.mockResolvedValue({ status: 'CKYC_BULK_PENDING' });
        renderPage();

        expect(await screen.findByText('Confirm your business type')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Public Limited Company' })).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'Section 8 (Companies Act, 2013)' })
        ).toBeInTheDocument();
        expect(screen.queryByText('We need a little more information')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        expect(await screen.findByText('Please select your business type')).toBeInTheDocument();
        expect(api.submitConstitution).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('radio', { name: 'Private Limited Company' }));
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

        await waitFor(() => expect(api.submitConstitution).toHaveBeenCalledWith('D'));
    });

    it('keeps the on-hold screen when CTRLPay lists no business types to pick from', async () => {
        showStatus(awaitingType([]));
        renderPage();

        expect(await screen.findByText('We need a little more information')).toBeInTheDocument();
        expect(screen.queryByText('Confirm your business type')).not.toBeInTheDocument();
    });
});

describe('CTRLPay onboarding: proprietor and phone codes', () => {
    it('sends and checks the CKYC code', async () => {
        const proprietor = (code: string, resends: number) =>
            onboardingStatus(code, {
                application: {
                    status: code,
                    customerName: 'ABC KUMAR',
                    constitutionCode: 'A',
                    constitutionDescription: 'Sole Proprietorship',
                },
                ckycResendsLeft: resends,
            });
        api.getOnboardingStatus
            .mockResolvedValueOnce(proprietor('CKYC_INITIATED', 2))
            .mockResolvedValue(proprietor('CKYC_PENDING_OTP_SENT', 0));
        api.sendCkycOtp.mockResolvedValue({ status: 'CKYC_PENDING_OTP_SENT' });
        api.verifyCkycOtp.mockResolvedValue({ status: 'DOCUMENT_VERIFICATION_PENDING' });
        renderPage();

        expect(await screen.findByText('ABC KUMAR')).toBeInTheDocument();
        expect(screen.getByText('Sole Proprietorship')).toBeInTheDocument();
        await clickWhenEnabled('Send code');

        expect(await screen.findByRole('button', { name: 'No resends left' })).toBeDisabled();
        await enterCode('482913');
        await clickWhenEnabled('Verify');

        await waitFor(() => expect(api.verifyCkycOtp).toHaveBeenCalledWith('482913'));
    });

    it('holds the phone code resend for the cooldown, then verifies', async () => {
        showStatus(
            onboardingStatus('VERIFY_PHONE', {
                phoneOtpSentAt: new Date().toISOString(),
                verificationMobile: 'XXXXXX2345',
            })
        );
        api.verifyPhoneOtp.mockResolvedValue({ status: 'DOCUMENT_ANALYSIS_PENDING' });
        renderPage();

        expect(
            await screen.findByText('Enter the 6-digit code sent to XXXXXX2345.')
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Your documents are submitted. Confirm your mobile number XXXXXX2345 with a one-time code to start the checks.'
            )
        ).toHaveClass('text-center');
        expect(screen.getByRole('button', { name: /Resend code in \d+s/ })).toBeDisabled();
        await enterCode('482913');
        await clickWhenEnabled('Verify');

        await waitFor(() => expect(api.verifyPhoneOtp).toHaveBeenCalledWith('482913'));
    });

    it('shows the attempts left after a wrong code, asks for a new code when they run out, and clears on resend', async () => {
        showStatus(
            onboardingStatus('VERIFY_PHONE', {
                phoneOtpSentAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
                verificationMobile: 'XXXXXX2345',
            })
        );
        const refused = (message: string, status: number, attemptsRemaining: number) =>
            new CtrlPayRequestError(message, {
                notified: true,
                status,
                details: { attemptsRemaining },
            });
        api.verifyPhoneOtp
            .mockRejectedValueOnce(
                refused('Invalid OTP. Please try again. You have 2 attempts left.', 400, 2)
            )
            .mockRejectedValueOnce(
                refused('Maximum OTP attempts exceeded. Please request a new OTP.', 429, 0)
            );
        api.sendPhoneOtp.mockResolvedValue({
            sentAt: new Date().toISOString(),
            cooldownSeconds: 30,
        });
        renderPage();

        await screen.findByText('Enter the 6-digit code sent to XXXXXX2345.');
        expect(screen.queryByText(/Invalid OTP|Maximum OTP/)).not.toBeInTheDocument();

        await enterCode('000000');
        await clickWhenEnabled('Verify');
        expect(await screen.findByText('Invalid OTP. 2 attempts left.')).toBeInTheDocument();

        await enterCode('111111');
        await clickWhenEnabled('Verify');
        expect(
            await screen.findByText('Maximum OTP attempts exceeded. Please request a new OTP.')
        ).toBeInTheDocument();
        expect(dispatch).not.toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ variant: 'error' }) })
        );

        await clickWhenEnabled('Resend code');
        await waitFor(() => expect(api.sendPhoneOtp).toHaveBeenCalledTimes(1));
        await waitFor(() =>
            expect(screen.queryByText(/Invalid OTP|Maximum OTP/)).not.toBeInTheDocument()
        );
    });
});

describe('CTRLPay onboarding: documents', () => {
    beforeEach(() => {
        showStatus(onboardingStatus('CKYC_BULK_PENDING'));
    });

    it('uploads a document as base64 and refuses unsupported files before calling the API', async () => {
        api.getDocuments.mockResolvedValue(companyChecklist());
        api.uploadDocument.mockResolvedValue({ fileName: 'pan_card' });
        const { container } = renderPage();
        expect(await screen.findByText('PAN card of Legal Entity')).toBeInTheDocument();

        const inputs = () => container.querySelectorAll<HTMLInputElement>('input[type="file"]');
        fireEvent.change(inputs()[0], {
            target: { files: [new File(['%PDF-1'], 'pan.pdf', { type: 'application/pdf' })] },
        });
        await waitFor(() =>
            expect(api.uploadDocument).toHaveBeenCalledWith({
                fileName: 'pan_card',
                contentType: 'application/pdf',
                data: 'JVBERi0x',
                originalName: 'pan.pdf',
            })
        );

        fireEvent.change(inputs()[1], {
            target: { files: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] },
        });
        await waitFor(() =>
            expect(dispatch).toHaveBeenCalledWith(
                toast('error', 'Only PDF, JPG, PNG or TIFF files can be uploaded.')
            )
        );
        expect(api.uploadDocument).toHaveBeenCalledTimes(1);
    });

    it('keeps submit enabled and asks the user to wait while documents are uploading', async () => {
        api.getDocuments.mockResolvedValue(
            companyChecklist({
                panCard: checklistDocument('pan_card', 'PROCESSING', 'PAN card of Legal Entity'),
            })
        );
        renderPage();

        expect(await screen.findByText('Uploading')).toBeInTheDocument();
        expect(
            screen.queryByText('Submit unlocks once every required document shows Uploaded.')
        ).not.toBeInTheDocument();

        fireEvent.change(screen.getByPlaceholderText('Building, street, area, city'), {
            target: { value: 'Unit 402, Lower Parel, Mumbai' },
        });
        fireEvent.change(screen.getByPlaceholderText('400013'), { target: { value: '400013' } });
        const submit = screen.getByRole('button', { name: 'Submit for verification' });
        expect(submit).toBeEnabled();
        fireEvent.click(submit);

        await waitFor(() =>
            expect(dispatch).toHaveBeenCalledWith(
                toast('info', 'Your documents are being uploaded. Please wait.')
            )
        );
        expect(api.submitApplication).not.toHaveBeenCalled();
    });

    it('asks for the missing documents when submit is clicked too early', async () => {
        api.getDocuments.mockResolvedValue(companyChecklist());
        renderPage();

        const submit = await screen.findByRole('button', { name: 'Submit for verification' });
        expect(submit).toBeEnabled();
        fireEvent.click(submit);

        await waitFor(() =>
            expect(dispatch).toHaveBeenCalledWith(
                toast('info', 'Please attach every required document before submitting.')
            )
        );
        expect(api.submitApplication).not.toHaveBeenCalled();
    });

    it('submits the place of business once the checklist is complete', async () => {
        api.getDocuments.mockResolvedValue(
            companyChecklist({
                panCard: checklistDocument('pan_card', 'UPLOADED'),
                entityDocuments: [checklistDocument('CERTIFICATE_OF_INCORPORATION', 'VERIFIED')],
                complete: true,
            })
        );
        api.submitApplication.mockResolvedValue({ status: 'DOCUMENT_ANALYSIS_PENDING' });
        renderPage();

        fireEvent.change(await screen.findByPlaceholderText('Building, street, area, city'), {
            target: { value: 'Unit 402, Lower Parel, Mumbai' },
        });
        fireEvent.change(screen.getByPlaceholderText('400013'), { target: { value: '400013' } });
        await clickWhenEnabled('Submit for verification');

        await waitFor(() =>
            expect(api.submitApplication).toHaveBeenCalledWith({
                address: 'Unit 402, Lower Parel, Mumbai',
                pincode: '400013',
                googlePin: '',
            })
        );
    });

    it('sends a Google Maps link of the premises and refuses any other link', async () => {
        api.getDocuments.mockResolvedValue(
            companyChecklist({
                panCard: checklistDocument('pan_card', 'UPLOADED'),
                entityDocuments: [checklistDocument('CERTIFICATE_OF_INCORPORATION', 'VERIFIED')],
                complete: true,
            })
        );
        api.submitApplication.mockResolvedValue({ status: 'DOCUMENT_ANALYSIS_PENDING' });
        renderPage();

        fireEvent.change(await screen.findByPlaceholderText('Building, street, area, city'), {
            target: { value: 'Unit 402, Lower Parel, Mumbai' },
        });
        fireEvent.change(screen.getByPlaceholderText('400013'), { target: { value: '400013' } });
        const pin = screen.getByPlaceholderText('https://maps.app.goo.gl/...');
        fireEvent.change(pin, { target: { value: 'https://example.com/office' } });
        fireEvent.blur(pin);

        expect(
            await screen.findByText('Please enter a valid Google Maps link')
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Submit for verification' }));
        await waitFor(() =>
            expect(screen.getByText('Please enter a valid Google Maps link')).toBeInTheDocument()
        );
        expect(api.submitApplication).not.toHaveBeenCalled();

        fireEvent.change(pin, { target: { value: 'https://maps.app.goo.gl/AbC123' } });
        await clickWhenEnabled('Submit for verification');

        await waitFor(() =>
            expect(api.submitApplication).toHaveBeenCalledWith({
                address: 'Unit 402, Lower Parel, Mumbai',
                pincode: '400013',
                googlePin: 'https://maps.app.goo.gl/AbC123',
            })
        );
    });

    it('goes back to search the PAN again after confirming, and returns', async () => {
        api.getDocuments.mockResolvedValue(companyChecklist());
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Go Back' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Search again' }));
        expect(await screen.findByText('Verify your business')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Go Back' }));
        expect(await screen.findByText('Upload your documents')).toBeInTheDocument();
    });

    it('opens an uploaded document in a new tab, and offers no view for empty slots', async () => {
        api.getDocuments.mockResolvedValue(
            companyChecklist({
                panCard: checklistDocument('pan_card', 'UPLOADED', 'PAN card of Legal Entity'),
            })
        );
        api.getDocumentFile.mockResolvedValue({
            fileName: 'pan_card',
            contentType: 'application/pdf',
            data: 'JVBERi0xLjQ=',
        });
        const viewer = { opener: window, location: { replace: vi.fn() }, close: vi.fn() };
        const open = vi.spyOn(window, 'open').mockReturnValue(viewer as unknown as Window);
        const originalUrl = {
            createObjectURL: URL.createObjectURL,
            revokeObjectURL: URL.revokeObjectURL,
        };
        const createObjectURL = vi.fn().mockReturnValue('blob:ctrlpay-document');
        Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
        renderPage();

        fireEvent.click(
            await screen.findByRole('button', { name: 'View PAN card of Legal Entity' })
        );

        await waitFor(() =>
            expect(viewer.location.replace).toHaveBeenCalledWith('blob:ctrlpay-document')
        );
        const [blob] = createObjectURL.mock.calls[0] as [Blob];
        expect(blob.type).toBe('application/pdf');
        expect(blob.size).toBe(8);
        expect(open).toHaveBeenCalledWith('', '_blank');
        expect(viewer.opener).toBeNull();
        expect(api.getDocumentFile).toHaveBeenCalledWith('pan_card');
        expect(screen.getAllByRole('button', { name: /^View / })).toHaveLength(1);
        open.mockRestore();
        Object.assign(URL, originalUrl);
    });

    it('closes the blank tab and explains when a document cannot be opened', async () => {
        api.getDocuments.mockResolvedValue(
            companyChecklist({
                panCard: checklistDocument('pan_card', 'UPLOADED', 'PAN card of Legal Entity'),
            })
        );
        api.getDocumentFile.mockRejectedValue(
            new CtrlPayRequestError(
                'This document cannot be opened right now. Please try again in a minute.'
            )
        );
        const viewer = { opener: window, location: { replace: vi.fn() }, close: vi.fn() };
        const open = vi.spyOn(window, 'open').mockReturnValue(viewer as unknown as Window);
        renderPage();

        fireEvent.click(
            await screen.findByRole('button', { name: 'View PAN card of Legal Entity' })
        );

        await waitFor(() => expect(viewer.close).toHaveBeenCalled());
        expect(dispatch).toHaveBeenCalledWith(
            toast(
                'error',
                'This document cannot be opened right now. Please try again in a minute.'
            )
        );
        expect(viewer.location.replace).not.toHaveBeenCalled();
        open.mockRestore();
    });
});

describe('CTRLPay onboarding: review', () => {
    it('stops on a duplicate PAN and lets the PAN be checked again', async () => {
        showStatus(onboardingStatus('DUPLICATE_PAN'));
        renderPage();

        expect(await screen.findByText('This PAN already has a wallet')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Use a different CTRLPay account' })
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Check the PAN' }));

        expect(await screen.findByText('Verify your business')).toBeInTheDocument();
    });

    it.each([
        ['NEW_DEVICE_PLEASE_INITIATE_BINDING', 'Install the app and bind your device'],
        ['ACCOUNT_BLOCKED', 'Your CTRLPay account is locked'],
        ['SOFT_REJECT', 'Your application is on hold'],
        ['SOMETHING_NEW', 'Verification in progress'],
    ])('explains %s in Peko words', async (code, title) => {
        showStatus(onboardingStatus(code));
        renderPage();

        expect(await screen.findByText(title)).toBeInTheDocument();
    });

    it('asks for updated consent while the application is under review', async () => {
        showStatus(onboardingStatus('DOCUMENT_VERIFICATION_PENDING'));
        api.checkConsent.mockResolvedValue({
            required: true,
            consent: { masterName: 'CST20261101EXMP', text: 'Updated wording.' },
        });
        api.recordConsent.mockResolvedValue({ recorded: true });
        renderPage();

        expect(await screen.findByText('Updated wording.')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'I agree' }));

        await waitFor(() => expect(api.recordConsent).toHaveBeenCalledWith('CST20261101EXMP'));
        expect(dispatch).toHaveBeenCalledWith(
            toast('success', 'Thank you. Your consent is recorded.')
        );
    });

    it.each([
        ['EMAIL_ID_VERIFIED', 'Verify your business'],
        ['CONSENT_RECORDED', 'Verify your business'],
        ['DUPLICATE_PAN', 'This PAN already has a wallet'],
        ['ACCOUNT_BLOCKED', 'Your CTRLPay account is locked'],
    ])('does not run the separate consent check at %s', async (code, title) => {
        showStatus(onboardingStatus(code));
        renderPage();

        expect(await screen.findByText(title)).toBeInTheDocument();
        expect(api.checkConsent).not.toHaveBeenCalled();
    });

    it('shows the live wallet with its masked UPI ID and opens the dashboard', async () => {
        api.getOnboardingStatus
            .mockResolvedValueOnce(
                onboardingStatus('WALLET_CREATED', { vpa: 'vanta.logistics@ctrlpay' })
            )
            .mockResolvedValue(onboardingStatus('WALLET_CREATED', { dashboardEntered: true }));
        api.enterDashboard.mockResolvedValue({ dashboardEntered: true });
        renderPage();

        expect(await screen.findByText('Your company wallet is live')).toBeInTheDocument();
        expect(screen.getByText(`vant${'•'.repeat(11)}@ctrlpay`)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Show UPI ID' }));
        expect(screen.getByText('vanta.logistics@ctrlpay')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Go to dashboard' }));

        expect(await screen.findByRole('tab', { name: 'Dashboard' })).toBeInTheDocument();
        expect(api.enterDashboard).toHaveBeenCalled();
    });
});

describe('CTRLPay onboarding: an invitation onto another wallet', () => {
    const invited = () =>
        onboardingStatus('CKYC_BULK_PENDING', {
            application: {
                status: 'CKYC_BULK_PENDING',
                customerName: BUSINESS,
                constitutionCode: 'D',
                constitutionDescription: 'Private Limited Company',
                role: 'Admin',
                pendingWalletInvite: true,
            },
        });

    it('asks first, and declining carries on with the own application', async () => {
        showStatus(invited());
        api.declineWalletInvite.mockResolvedValue({ declined: true });
        renderPage();

        expect(
            await screen.findByText('You have been invited to another CTRLPay wallet')
        ).toBeInTheDocument();
        showStatus(onboardingStatus('CKYC_BULK_PENDING'));
        api.getDocuments.mockResolvedValue(companyChecklist());
        await clickWhenEnabled('Decline and continue');

        await waitFor(() => expect(api.declineWalletInvite).toHaveBeenCalled());
        expect(dispatch).toHaveBeenCalledWith(
            toast('success', 'Invitation declined. You can carry on with your own wallet.')
        );
        await waitFor(() =>
            expect(
                screen.queryByText('You have been invited to another CTRLPay wallet')
            ).not.toBeInTheDocument()
        );
        expect(api.acceptWalletInvite).not.toHaveBeenCalled();
    });

    it('joins the other wallet only after confirming', async () => {
        showStatus(invited());
        api.acceptWalletInvite.mockResolvedValue({ status: 'NEW_DEVICE_DETECTED' });
        renderPage();

        await clickWhenEnabled('Join that wallet');
        expect(api.acceptWalletInvite).not.toHaveBeenCalled();
        await clickWhenEnabled('Join wallet');

        await waitFor(() => expect(api.acceptWalletInvite).toHaveBeenCalled());
        expect(api.getOnboardingStatus).toHaveBeenCalledTimes(2);
    });
});
