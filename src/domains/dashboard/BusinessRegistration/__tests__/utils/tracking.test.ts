import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    buildTrackingSteps,
    docReuploadInfo,
    futureFollowup,
    humanizeDocType,
} from '../../utils/tracking';

const status = (overrides: Record<string, unknown> = {}) =>
    ({ createdAt: '2026-12-01T10:00:00Z', ...overrides }) as any;

describe('futureFollowup', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, 11, 7, 15, 0, 0));
    });
    afterEach(() => vi.useRealTimers());

    it('returns undefined for empty or malformed values', () => {
        expect(futureFollowup(undefined)).toBeUndefined();
        expect(futureFollowup(null)).toBeUndefined();
        expect(futureFollowup('')).toBeUndefined();
        expect(futureFollowup('07-12')).toBeUndefined();
        expect(futureFollowup('aa-bb-cccc')).toBeUndefined();
    });

    it('keeps today and future dates (DD-MM-YYYY and YYYY-MM-DD), returning the original string', () => {
        expect(futureFollowup('07-12-2026')).toBe('07-12-2026');
        expect(futureFollowup('2026-12-20')).toBe('2026-12-20');
        expect(futureFollowup('10/01/2027')).toBe('10/01/2027');
    });

    it('drops a follow-up date that has already passed', () => {
        expect(futureFollowup('06-12-2026')).toBeUndefined();
        expect(futureFollowup('2026-11-30')).toBeUndefined();
    });
});

describe('docReuploadInfo', () => {
    it('is null unless the vendor status is FAILED', () => {
        expect(docReuploadInfo(status({ vendorStatus: 'SENT' }))).toBeNull();
        expect(
            docReuploadInfo(status({ vendorStatus: 'SENDING', vendorStages: { documents: { status: 'failed' } } }))
        ).toBeNull();
    });

    it('is null when the failure is in another stage', () => {
        expect(
            docReuploadInfo(
                status({ vendorStatus: 'FAILED', vendorStages: { documents: { status: 'success' } } })
            )
        ).toBeNull();
        expect(docReuploadInfo(status({ vendorStatus: 'FAILED' }))).toBeNull();
    });

    it('lists only the failed documents with their reason', () => {
        expect(
            docReuploadInfo(
                status({
                    vendorStatus: 'FAILED',
                    vendorStages: {
                        documents: {
                            status: 'failed',
                            meta: {
                                results: [
                                    { docType: 'service_utilityBill', status: 'failed', reason: 'Blurry' },
                                    { docType: 'directors_0_panCard', status: 'success' },
                                    { docType: 'directors_0_photo', status: 'failed' },
                                ],
                            },
                        },
                    },
                })
            )
        ).toEqual({
            failedDocs: [
                { docType: 'service_utilityBill', reason: 'Blurry' },
                { docType: 'directors_0_photo', reason: undefined },
            ],
        });
    });

    it('returns an empty list when the stage failed without per-document detail', () => {
        expect(
            docReuploadInfo(status({ vendorStatus: 'FAILED', vendorStages: { documents: { status: 'failed' } } }))
        ).toEqual({ failedDocs: [] });
    });
});

describe('humanizeDocType', () => {
    it.each([
        ['directors_1_bankStatement', 'Directors 1 Bank Statement'],
        ['service_utilityBill', 'Service Utility Bill'],
        ['photo', 'Photo'],
    ])('%s -> %s', (input, expected) => {
        expect(humanizeDocType(input)).toBe(expected);
    });
});

describe('buildTrackingSteps', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(2026, 11, 7, 15, 0, 0));
    });
    afterEach(() => vi.useRealTimers());

    const step = (steps: ReturnType<typeof buildTrackingSteps>, title: string) =>
        steps.find(s => s.title === title)!;

    it('marks submission complete, dated from submittedAt (falling back to createdAt)', () => {
        const [submitted] = buildTrackingSteps(status({ submittedAt: '2026-12-05T10:00:00Z' }));
        expect(submitted.status).toBe('completed');
        expect(submitted.date).toBe('5 December 2026');

        expect(buildTrackingSteps(status())[0].date).toBe('1 December 2026');
    });

    it('leaves everything after submission pending when nothing has been filed', () => {
        const steps = buildTrackingSteps(status());

        expect(steps.map(s => s.status)).toEqual(['completed', 'pending', 'pending', 'pending']);
        expect(step(steps, 'Processing started').description).toMatch(/relationship manager/);
    });

    it('shows filing as processing while SENDING', () => {
        const filing = step(buildTrackingSteps(status({ vendorStatus: 'SENDING' })), 'Filed with our filing partner');

        expect(filing.status).toBe('processing');
        expect(filing.note).toMatch(/Sending your application/);
    });

    it('completes filing and processing once SENT with an engagement', () => {
        const steps = buildTrackingSteps(
            status({ vendorStatus: 'SENT', engagement: { rm: 'Priya', date_started: '2026-12-02' } })
        );

        expect(step(steps, 'Filed with our filing partner').status).toBe('completed');
        expect(step(steps, 'Processing started').status).toBe('completed');
        expect(step(steps, 'Processing started').date).toBe('2026-12-02');
    });

    it('never shows processing as completed ahead of filing (engagement exists, not yet sent)', () => {
        const steps = buildTrackingSteps(status({ engagement: { rm: 'Priya' } }));

        expect(step(steps, 'Filed with our filing partner').status).toBe('pending');
        expect(step(steps, 'Processing started').status).toBe('processing');
    });

    it('treats FAILED as a delay, adding "Pending with" exactly once plus the micro status', () => {
        const filing = step(
            buildTrackingSteps(
                status({
                    vendorStatus: 'FAILED',
                    engagement: {
                        pending_with: 'Pending with Government',
                        micro_status: 'Name approval',
                        last_notes: 'Resubmitted to MCA',
                    },
                })
            ),
            'Filed with our filing partner'
        );

        expect(filing.status).toBe('delayed');
        expect(filing.pendingWith).toBe('Pending with Government - Name approval');
        expect(filing.note).toBe('Resubmitted to MCA');
    });

    it('uses the default delay note and no pending label when the vendor gives no detail', () => {
        const filing = step(
            buildTrackingSteps(status({ vendorStatus: 'FAILED', engagement: { last_notes: 'Not Updated' } })),
            'Filed with our filing partner'
        );

        expect(filing.pendingWith).toBeUndefined();
        expect(filing.note).toMatch(/working with the concerned authorities/);
    });

    it('does not repeat the RM note on the processing step when filing is delayed', () => {
        const processing = step(
            buildTrackingSteps(
                status({
                    vendorStatus: 'FAILED',
                    engagement: { engagement_status: 'Active', last_notes: 'Waiting on DSC' },
                })
            ),
            'Processing started'
        );

        expect(processing.note).toBe('Status: Active');
    });

    it('includes the RM note on the processing step otherwise', () => {
        const processing = step(
            buildTrackingSteps(
                status({
                    vendorStatus: 'SENT',
                    engagement: { engagement_status: 'Active', last_notes: 'Waiting on DSC' },
                })
            ),
            'Processing started'
        );

        expect(processing.note).toBe('Status: Active • Waiting on DSC');
    });

    it('names the RM with the next future follow-up', () => {
        const processing = step(
            buildTrackingSteps(status({ engagement: { rm: 'Priya', next_followup: '10-12-2026' } })),
            'Processing started'
        );

        expect(processing.description).toBe('Handled by Priya • next update 10-12-2026');
    });

    it('omits a lapsed follow-up and falls back to the RM role when unassigned', () => {
        const processing = step(
            buildTrackingSteps(
                status({ engagement: { rm: 'Unassigned', rm_role: 'Company Secretary', next_followup: '01-12-2026' } })
            ),
            'Processing started'
        );

        expect(processing.description).toBe('Handled by Company Secretary');
    });

    it('completes the certificate step once an SRN exists', () => {
        expect(step(buildTrackingSteps(status()), 'Certificate of Incorporation').status).toBe('pending');
        expect(step(buildTrackingSteps(status({ srn: 'AB1234' })), 'Certificate of Incorporation').status).toBe(
            'completed'
        );
    });
});
