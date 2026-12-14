import { describe, expect, it } from 'vitest';

import {
    CtrlPayApplicationStatus,
    OnboardingChecklist,
    OnboardingDocument,
    OnboardingStatus,
} from '../../types/onboarding';
import {
    base64ToBlob,
    canRevisitPan,
    documentFileProblem,
    documentProgress,
    maskVpa,
    needsConsentCheck,
    readFileAsBase64,
    resolveOnboardingScreen,
    shouldPollStatus,
    stepIndexFor,
} from '../../utils/onboarding';

const status = (
    code: CtrlPayApplicationStatus | null,
    overrides: Partial<OnboardingStatus> = {}
): OnboardingStatus => ({
    connected: true,
    reconnectRequired: false,
    account: { email: 'admin@vanta.example' },
    application: code
        ? {
              status: code,
              customerName: null,
              constitutionCode: null,
              constitutionDescription: null,
          }
        : null,
    defaultMobile: null,
    ...overrides,
});

const doc = (
    fileName: string,
    docStatus: OnboardingDocument['status'],
    required = true
): OnboardingDocument => ({
    fileName,
    name: fileName,
    status: docStatus,
    remarks: null,
    required,
    uploadedFileName: null,
});

const checklist = (overrides: Partial<OnboardingChecklist>): OnboardingChecklist => ({
    constitutionCode: 'D',
    constitutionDescription: 'Private Limited Company',
    requirement: 'all',
    panCard: doc('pan_card', 'NOT_UPLOADED'),
    entityDocuments: [doc('A', 'NOT_UPLOADED'), doc('B', 'NOT_UPLOADED')],
    ovd: { ...doc('ovd_of_ubo', 'NOT_UPLOADED', false), ovdType: null },
    ovdBack: doc('ovd_of_ubo_back', 'NOT_UPLOADED', false),
    complete: false,
    ...overrides,
});

describe('resolveOnboardingScreen', () => {
    it('shows the landing page until the business signs in to CTRLPay', () => {
        expect(resolveOnboardingScreen(status(null, { connected: false, account: null }))).toBe(
            'landing'
        );
        expect(
            resolveOnboardingScreen(status(null, { connected: false, reconnectRequired: true }))
        ).toBe('landing');
    });

    it.each<[CtrlPayApplicationStatus, string]>([
        ['EMAIL_ID_VERIFIED', 'pan'],
        ['CONSENT_RECORDED', 'pan'],
        ['VERIFY_PHONE', 'pan'],
        ['CKYC_INITIATED', 'ckycOtp'],
        ['CKYC_PENDING_OTP_SENT', 'ckycOtp'],
        ['CKYC_PENDING_INVALID_OTP', 'ckycOtp'],
        ['CKYC_OTP_EXPIRED', 'ckycOtp'],
        ['CKYC_BULK_PENDING', 'documents'],
        ['CONSTITUTION_TYPE_PENDING', 'review'],
        ['DUPLICATE_PAN', 'review'],
        ['DOCUMENT_ANALYSIS_PENDING', 'review'],
        ['DOCUMENT_VERIFICATION_PENDING', 'review'],
        ['OSV_PENDING', 'review'],
        ['NEW_DEVICE_DETECTED', 'review'],
        ['INITIAL_DEVICE_BINDING', 'review'],
        ['SOFT_REJECT', 'review'],
        ['ACCOUNT_BLOCKED', 'review'],
        ['WALLET_CREATED', 'review'],
        ['SOMETHING_NEW', 'review'],
    ])('maps %s to the %s screen', (code, screen) => {
        expect(resolveOnboardingScreen(status(code))).toBe(screen);
    });

    it('asks for the business type only when CTRLPay lists types to pick from, without polling', () => {
        const pending = status('CONSTITUTION_TYPE_PENDING');
        const withChoices = status('CONSTITUTION_TYPE_PENDING', {
            application: {
                ...pending.application!,
                constitutionChoices: [{ code: 'D', description: 'Private Limited Company' }],
            },
        });

        expect(resolveOnboardingScreen(withChoices)).toBe('constitution');
        expect(shouldPollStatus(withChoices)).toBe(false);
        expect(resolveOnboardingScreen(pending)).toBe('review');
        expect(
            resolveOnboardingScreen(
                status('CONSTITUTION_TYPE_PENDING', {
                    application: { ...pending.application!, constitutionChoices: [] },
                })
            )
        ).toBe('review');
    });

    it('opens the wallet dashboard once the live screen has been passed', () => {
        expect(resolveOnboardingScreen(status('WALLET_CREATED', { dashboardEntered: true }))).toBe(
            'dashboard'
        );
    });
});

describe('polling and revisiting', () => {
    it('polls while CTRLPay works on the application, including unknown statuses', () => {
        expect(shouldPollStatus(status('DOCUMENT_ANALYSIS_PENDING'))).toBe(true);
        expect(shouldPollStatus(status('NEW_DEVICE_PLEASE_INITIATE_BINDING'))).toBe(true);
        expect(shouldPollStatus(status('SOMETHING_NEW'))).toBe(true);
    });

    it('does not poll where the business has to act', () => {
        [
            'WALLET_CREATED',
            'DUPLICATE_PAN',
            'ACCOUNT_BLOCKED',
            'USER_BLOCKED',
            'CKYC_BULK_PENDING',
        ].forEach(code => expect(shouldPollStatus(status(code))).toBe(false));
    });

    it('lets the PAN be searched again only before review starts', () => {
        expect(canRevisitPan('CKYC_BULK_PENDING')).toBe(true);
        expect(canRevisitPan('CKYC_PENDING_OTP_SENT')).toBe(true);
        expect(canRevisitPan('DUPLICATE_PAN')).toBe(true);
        expect(canRevisitPan('DOCUMENT_VERIFICATION_PENDING')).toBe(false);
        expect(canRevisitPan(undefined)).toBe(false);
    });

    it('puts documents on the second step and everything else on the first', () => {
        expect(stepIndexFor('pan')).toBe(0);
        expect(stepIndexFor('ckycOtp')).toBe(0);
        expect(stepIndexFor('documents')).toBe(1);
    });

    it('checks for updated consent once consent has been given, live wallet included', () => {
        [
            'CKYC_BULK_PENDING',
            'VERIFY_PHONE',
            'DOCUMENT_VERIFICATION_PENDING',
            'NEW_DEVICE_DETECTED',
            'WALLET_CREATED',
            'SOMETHING_NEW',
        ].forEach(code => expect(needsConsentCheck(status(code))).toBe(true));
    });

    it('leaves consent to the PAN step, and skips stopped or signed-out applications', () => {
        [
            'EMAIL_ID_VERIFIED',
            'CONSENT_RECORDED',
            'DUPLICATE_PAN',
            'ACCOUNT_BLOCKED',
            'USER_BLOCKED',
        ].forEach(code => expect(needsConsentCheck(status(code))).toBe(false));
        expect(needsConsentCheck(status(null))).toBe(false);
        expect(needsConsentCheck(status('WALLET_CREATED', { connected: false }))).toBe(false);
    });
});

describe('documents', () => {
    it('counts every required document, ignoring ones still uploading', () => {
        expect(
            documentProgress(
                checklist({
                    panCard: doc('pan_card', 'UPLOADED'),
                    entityDocuments: [doc('A', 'VERIFIED'), doc('B', 'PROCESSING')],
                })
            )
        ).toEqual({ done: 2, total: 3 });
    });

    it('needs one business proof plus both identity sides for a proprietor', () => {
        expect(
            documentProgress(
                checklist({
                    requirement: 'any',
                    panCard: doc('pan_card', 'UPLOADED'),
                    entityDocuments: [doc('A', 'UPLOADED'), doc('B', 'UPLOADED')],
                    ovd: { ...doc('ovd_of_ubo', 'UPLOADED'), ovdType: 'PASSPORT' },
                    ovdBack: doc('ovd_of_ubo_back', 'NOT_UPLOADED'),
                })
            )
        ).toEqual({ done: 4, total: 4 });
    });

    it('refuses unsupported or oversized files before upload', () => {
        expect(documentFileProblem({ type: 'application/pdf', size: 1024 })).toBeNull();
        expect(documentFileProblem({ type: 'text/plain', size: 10 })).toBe(
            'Only PDF, JPG, PNG or TIFF files can be uploaded.'
        );
        expect(documentFileProblem({ type: 'image/png', size: 5 * 1024 * 1024 })).toBeNull();
        expect(documentFileProblem({ type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toBe(
            'Files must be 5 MB or smaller.'
        );
        expect(
            documentFileProblem(
                { type: 'application/pdf', size: 5 * 1024 * 1024 + 1 },
                'CERTIFICATE_OF_INCORPORATION'
            )
        ).toBe('Files must be 5 MB or smaller.');
    });

    it.each(['KYC_OF_BENEFICIAL_OWNER_MANAGERS_OFFICERS', 'KYC_OF_DESIGNATED_PARTNERS'])(
        'takes a combined %s PDF over 5 MB without naming a limit',
        fileName => {
            const pdf = (size: number) => ({ type: 'application/pdf', size });

            expect(documentFileProblem(pdf(12 * 1024 * 1024), fileName)).toBeNull();
            expect(documentFileProblem(pdf(20 * 1024 * 1024), fileName)).toBeNull();
            expect(documentFileProblem(pdf(20 * 1024 * 1024 + 1), fileName)).toBe(
                'This file is too large. Please upload a smaller file.'
            );
            expect(documentFileProblem({ type: 'text/plain', size: 10 }, fileName)).toBe(
                'Only PDF, JPG, PNG or TIFF files can be uploaded.'
            );
        }
    );

    it('reads a file as standard base64', async () => {
        const file = new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0xff])]);

        expect(await readFileAsBase64(file)).toBe('JVBERi3/');
    });

    it('turns base64 back into a typed blob', async () => {
        const blob = base64ToBlob('JVBERi3/', 'application/pdf');

        expect(blob.type).toBe('application/pdf');
        expect(blob.size).toBe(6);
        expect(await readFileAsBase64(blob)).toBe('JVBERi3/');
    });
});

describe('masking', () => {
    it('keeps the first four characters and the handle of a UPI ID', () => {
        expect(maskVpa('vanta.logistics@ctrlpay')).toBe(`vant${'•'.repeat(11)}@ctrlpay`);
        expect(maskVpa('ab@upi')).toBe(`ab${'•'.repeat(4)}@upi`);
    });
});
