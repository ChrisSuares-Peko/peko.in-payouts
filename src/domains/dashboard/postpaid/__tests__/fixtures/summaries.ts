import { PostpaidSummary } from '../../types';

export type SummaryCardExpect = {
    tag?: string;
    open?: boolean;
    alert?: 'error' | 'warning';
    texts?: string[];
    absent?: string[];
    buttons?: string[];
    links?: string[];
    serviceChips?: number;
    hideButton?: string;
    barColor?: 'amber';
};

export type SummaryHeaderExpect = {
    value?: string;
    pill?: string;
    badge?: string;
    dot?: 'amber' | 'green' | 'red' | null;
    barWidth?: number;
    barColor?: 'amber';
    ariaLabel?: string;
};

export type SummaryScenario = {
    summary: PostpaidSummary;
    expect: { card: SummaryCardExpect | null; header: SummaryHeaderExpect | null };
};

export const SUMMARY_TODAY = '2026-12-03';

export const SUMMARY_SCENARIOS: Record<string, SummaryScenario> = {
    hidden: {
        summary: {
            state: 'hidden',
        },
        expect: {
            card: null,
            header: null,
        },
    },
    notApplied: {
        summary: {
            state: 'notApplied',
            promo: {
                paymentDays: 20,
                paymentMethods: ['autopay', 'bankTransfer'],
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                texts: [
                    'New',
                    'Peko Postpaid',
                    'Buy now, pay once a month',
                    'A monthly credit limit for your business purchases on Peko.',
                    'Pay at checkout without topping up your wallet',
                    'One bill a month, on the date you activate',
                    '20 days to pay, by autopay or bank transfer',
                    'Use it for',
                    'Keep your company documents ready before you start.',
                ],
                serviceChips: 3,
                buttons: ['Apply for Postpaid'],
                hideButton: 'Hide for 30 days',
            },
            header: {
                pill: 'Get Postpaid',
                badge: 'New',
                ariaLabel: 'Peko Postpaid: get a monthly credit limit',
            },
        },
    },
    notAppliedBankOnly: {
        summary: {
            state: 'notApplied',
            promo: {
                paymentDays: 15,
                paymentMethods: ['bankTransfer'],
                eligibleServices: [
                    'bbps_utility_electricity',
                    'tbo_airline',
                    'ecommerce',
                    'JRI_prepaid',
                ],
            },
        },
        expect: {
            card: {
                texts: ['15 days to pay, by bank transfer', '+1 more'],
                serviceChips: 3,
                buttons: ['Apply for Postpaid'],
            },
            header: {
                pill: 'Get Postpaid',
            },
        },
    },
    draft: {
        summary: {
            state: 'draft',
            application: {
                id: 12,
                reference: 'PPA-12',
                status: 'draft',
                stage: null,
                submittedAt: null,
                updatedAt: '2026-12-02T13:10:00.000Z',
                openRequests: 0,
                request: null,
            },
        },
        expect: {
            card: {
                tag: 'Draft',
                texts: ['Finish your application', 'Draft saved 02 Dec 2026, 06:40 PM'],
                buttons: ['Continue application'],
            },
            header: {
                value: 'Finish applying',
                dot: null,
                ariaLabel: 'Peko Postpaid: finish your application',
            },
        },
    },
    submitted: {
        summary: {
            state: 'inReview',
            application: {
                id: 12,
                reference: 'PPA-12',
                status: 'submitted',
                stage: 'submitted',
                submittedAt: '2026-12-01T05:20:00.000Z',
                updatedAt: '2026-12-01T05:20:00.000Z',
                openRequests: 0,
                request: null,
            },
        },
        expect: {
            card: {
                tag: 'In review',
                texts: [
                    'We’re reviewing your application',
                    'Step 1 of 5 · Submitted 01 Dec 2026',
                    'Most reviews finish within a few working days. We’ll email you at every update.',
                ],
                buttons: ['View application'],
            },
            header: {
                value: 'In review',
                dot: null,
                ariaLabel: 'Peko Postpaid: application in review',
            },
        },
    },
    inReview: {
        summary: {
            state: 'inReview',
            application: {
                id: 12,
                reference: 'PPA-12',
                status: 'inReview',
                stage: 'review',
                submittedAt: '2026-12-01T05:20:00.000Z',
                updatedAt: '2026-12-02T04:00:00.000Z',
                openRequests: 0,
                request: null,
            },
        },
        expect: {
            card: {
                tag: 'In review',
                texts: ['We’re reviewing your application', 'Step 2 of 5 · Submitted 01 Dec 2026'],
                buttons: ['View application'],
            },
            header: {
                value: 'In review',
                dot: null,
            },
        },
    },
    infoNeeded: {
        summary: {
            state: 'infoNeeded',
            application: {
                id: 12,
                reference: 'PPA-12',
                status: 'infoRequested',
                stage: 'review',
                submittedAt: '2026-12-01T05:20:00.000Z',
                updatedAt: '2026-12-02T04:00:00.000Z',
                openRequests: 1,
                request: {
                    title: 'Bank statement for March 2026',
                    description:
                        'The statements you uploaded don’t include March 2026. Upload that month’s statement.',
                },
            },
        },
        expect: {
            card: {
                tag: 'Action needed',
                texts: [
                    'We need one more document',
                    'Bank statement for March 2026',
                    'The statements you uploaded don’t include March 2026. Upload that month’s statement.',
                ],
                buttons: ['Upload document'],
            },
            header: {
                value: 'Action needed',
                dot: 'amber',
                ariaLabel: 'Peko Postpaid: 1 document needed',
            },
        },
    },
    infoNeededTwo: {
        summary: {
            state: 'infoNeeded',
            application: {
                id: 12,
                reference: 'PPA-12',
                status: 'infoRequested',
                stage: 'review',
                submittedAt: '2026-12-01T05:20:00.000Z',
                updatedAt: '2026-12-02T04:00:00.000Z',
                openRequests: 2,
                request: {
                    title: 'Bank statement for March 2026',
                    description:
                        'The statements you uploaded don’t include March 2026. Upload that month’s statement.',
                },
            },
        },
        expect: {
            card: {
                tag: 'Action needed',
                texts: ['We need 2 more documents', 'Bank statement for March 2026', '+1 more'],
                buttons: ['Upload documents'],
            },
            header: {
                value: 'Action needed',
                dot: 'amber',
                ariaLabel: 'Peko Postpaid: 2 documents needed',
            },
        },
    },
    approved: {
        summary: {
            state: 'approved',
            application: {
                id: 12,
                reference: 'PPA-12',
                status: 'approved',
                stage: 'agreement',
                submittedAt: '2026-12-01T05:20:00.000Z',
                updatedAt: '2026-12-02T04:00:00.000Z',
                openRequests: 0,
                request: null,
            },
            offer: {
                creditLimit: '50000.00',
            },
        },
        expect: {
            card: {
                tag: 'Approved',
                texts: [
                    'Your Postpaid limit is ready',
                    '₹ 50,000.00',
                    'credit limit',
                    'Choose how to pay your bills and accept the agreement to start using it.',
                ],
                buttons: ['Review offer and activate'],
            },
            header: {
                value: '₹ 50,000.00 ready',
                dot: 'green',
                ariaLabel: 'Peko Postpaid: ₹ 50,000.00 limit ready to activate',
            },
        },
    },
    activeReady: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '50000.00',
                onHold: '0.00',
                used: '0.00',
                paymentMethod: 'autopay',
                mandate: {
                    cardBrand: 'visa',
                    last4: '4417',
                },
                hasBills: false,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '0.00',
                    transactionCount: 0,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: null,
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                open: true,
                texts: [
                    '₹ 50,000.00',
                    'available of ₹ 50,000.00',
                    'Used ₹ 0.00',
                    '0%',
                    'Pay with Peko Postpaid at checkout. Your first bill is issued on 01 Jan 2027.',
                    'Use it for',
                ],
                serviceChips: 3,
                buttons: [],
            },
            header: {
                value: '₹ 50,000.00',
                dot: null,
                ariaLabel: 'Peko Postpaid: ₹ 50,000.00 available.',
                barWidth: 0,
            },
        },
    },
    activeNoBill: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '48164.00',
                onHold: '0.00',
                used: '1836.00',
                paymentMethod: 'autopay',
                mandate: {
                    cardBrand: 'visa',
                    last4: '4417',
                },
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: null,
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                open: true,
                texts: [
                    '₹ 48,164.00',
                    'available of ₹ 50,000.00',
                    'Used ₹ 1,836.00',
                    '4%',
                    'December bill so far',
                    '₹ 1,836.00',
                    '3 transactions',
                    'Your December bill is issued on 01 Jan 2027 and due on 05 Jan 2027.',
                ],
                buttons: ['View transactions', 'Pay early'],
            },
            header: {
                value: '₹ 48,164.00',
                dot: null,
                ariaLabel: 'Peko Postpaid: ₹ 48,164.00 available.',
                barWidth: 3.67,
            },
        },
    },
    activeDueAutopay: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '45790.25',
                onHold: '0.00',
                used: '4209.75',
                paymentMethod: 'autopay',
                mandate: {
                    cardBrand: 'visa',
                    last4: '4417',
                },
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '2373.75',
                    paidAmount: '0.00',
                    amountDue: '2373.75',
                    dueDate: '2026-12-05',
                    status: 'open',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                open: true,
                texts: [
                    '₹ 45,790.25',
                    'Used ₹ 4,209.75',
                    '8%',
                    'November bill',
                    'Due in 2 days',
                    '₹ 2,373.75',
                    'Autopay charges Visa •• 4417 on 05 Dec 2026.',
                    'December bill so far',
                    '₹ 1,836.00',
                ],
                buttons: ['View bill', 'Pay early'],
            },
            header: {
                value: '₹ 45,790.25',
                dot: null,
                ariaLabel:
                    'Peko Postpaid: ₹ 45,790.25 available. November bill of ₹ 2,373.75 due on 05 Dec 2026.',
                barWidth: 8.42,
            },
        },
    },
    activeDueBankTransfer: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '45790.25',
                onHold: '0.00',
                used: '4209.75',
                paymentMethod: 'bankTransfer',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '2373.75',
                    paidAmount: '0.00',
                    amountDue: '2373.75',
                    dueDate: '2026-12-05',
                    status: 'open',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                texts: [
                    'November bill',
                    'Due in 2 days',
                    'Pay by bank transfer by 05 Dec 2026.',
                    'December bill so far',
                ],
                buttons: ['Pay ₹ 2,373.75'],
                links: ['View bill'],
            },
            header: {
                value: '₹ 45,790.25',
                dot: 'amber',
                barWidth: 8.42,
            },
        },
    },
    activeDueNoMandate: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '45790.25',
                onHold: '0.00',
                used: '4209.75',
                paymentMethod: 'autopay',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '2373.75',
                    paidAmount: '0.00',
                    amountDue: '2373.75',
                    dueDate: '2026-12-05',
                    status: 'open',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                texts: ['Autopay has no card mandate yet. Pay by bank transfer by 05 Dec 2026.'],
                buttons: ['Pay ₹ 2,373.75'],
                links: ['View bill'],
            },
            header: {
                value: '₹ 45,790.25',
                dot: 'amber',
            },
        },
    },
    activePastDueAutopay: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '45790.25',
                onHold: '0.00',
                used: '4209.75',
                paymentMethod: 'autopay',
                mandate: {
                    cardBrand: 'visa',
                    last4: '4417',
                },
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-02',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '2373.75',
                    paidAmount: '0.00',
                    amountDue: '2373.75',
                    dueDate: '2026-12-02',
                    status: 'open',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                texts: [
                    'Past due',
                    'This bill was due on 02 Dec 2026. Pay it now to avoid a pause.',
                ],
                buttons: ['Pay ₹ 2,373.75'],
                links: ['View bill'],
            },
            header: {
                value: '₹ 45,790.25',
                dot: 'amber',
            },
        },
    },
    activePending: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '45790.25',
                onHold: '0.00',
                used: '4209.75',
                paymentMethod: 'bankTransfer',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '2373.75',
                    paidAmount: '0.00',
                    amountDue: '2373.75',
                    dueDate: '2026-12-05',
                    status: 'open',
                },
                pendingPayment: {
                    id: 88,
                    amount: '2373.75',
                    createdAt: '2026-12-02T06:15:00.000Z',
                },
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                texts: [
                    'November bill',
                    'Awaiting verification',
                    '₹ 2,373.75',
                    'We got your bank transfer of ₹ 2,373.75 on 02 Dec 2026. The bill closes once our team verifies it.',
                    'December bill so far',
                ],
                buttons: ['View bill'],
            },
            header: {
                value: '₹ 45,790.25',
                dot: null,
                ariaLabel:
                    'Peko Postpaid: ₹ 45,790.25 available. November bill of ₹ 2,373.75 due on 05 Dec 2026. Bank transfer awaiting verification.',
            },
        },
    },
    activeNearLimit: {
        summary: {
            state: 'active',
            account: {
                id: 7,
                status: 'active',
                frozenReason: null,
                creditLimit: '50000.00',
                available: '3800.00',
                onHold: '0.00',
                used: '46200.00',
                paymentMethod: 'bankTransfer',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '4080.00',
                    transactionCount: 5,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '42120.00',
                    paidAmount: '0.00',
                    amountDue: '42120.00',
                    dueDate: '2026-12-05',
                    status: 'open',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Active',
                texts: [
                    '₹ 3,800.00',
                    'Used ₹ 46,200.00',
                    '92%',
                    'You’ve used 92% of your limit. Pay early to free up credit for new purchases.',
                    'November bill',
                    'Due in 2 days',
                    '₹ 42,120.00',
                    'Pay by bank transfer by 05 Dec 2026.',
                ],
                absent: ['December bill so far'],
                buttons: ['Pay early', 'View bill'],
                barColor: 'amber',
            },
            header: {
                value: '₹ 3,800.00',
                barColor: 'amber',
                dot: 'amber',
                ariaLabel:
                    'Peko Postpaid: ₹ 3,800.00 available. November bill of ₹ 42,120.00 due on 05 Dec 2026. 92% of your limit used.',
                barWidth: 92.4,
            },
        },
    },
    pausedOverdue: {
        summary: {
            state: 'paused',
            account: {
                id: 7,
                status: 'frozen',
                frozenReason: 'overdue',
                creditLimit: '50000.00',
                available: '35650.00',
                onHold: '0.00',
                used: '14350.00',
                paymentMethod: 'bankTransfer',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '0.00',
                    transactionCount: 0,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 33,
                    billMonth: '2026-10',
                    totalAmount: '12350.00',
                    paidAmount: '0.00',
                    amountDue: '12350.00',
                    dueDate: '2026-11-05',
                    status: 'overdue',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Paused',
                open: true,
                alert: 'error',
                texts: [
                    'Postpaid is paused',
                    'Your October bill of ₹ 12,350.00 was due on 05 Nov 2026. Pay it to use Postpaid again.',
                ],
                buttons: ['Pay ₹ 12,350.00'],
                links: ['View bill'],
            },
            header: {
                value: 'Paused',
                dot: 'red',
                ariaLabel: 'Peko Postpaid is paused',
            },
        },
    },
    pausedOverduePending: {
        summary: {
            state: 'paused',
            account: {
                id: 7,
                status: 'frozen',
                frozenReason: 'overdue',
                creditLimit: '50000.00',
                available: '35650.00',
                onHold: '0.00',
                used: '14350.00',
                paymentMethod: 'bankTransfer',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '0.00',
                    transactionCount: 0,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 33,
                    billMonth: '2026-10',
                    totalAmount: '12350.00',
                    paidAmount: '0.00',
                    amountDue: '12350.00',
                    dueDate: '2026-11-05',
                    status: 'overdue',
                },
                pendingPayment: {
                    id: 90,
                    amount: '12350.00',
                    createdAt: '2026-12-02T09:30:00.000Z',
                },
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Paused',
                alert: 'warning',
                texts: [
                    'Postpaid is paused',
                    'We got your bank transfer of ₹ 12,350.00 on 02 Dec 2026. Postpaid resumes once our team verifies it.',
                ],
                buttons: ['View bill'],
            },
            header: {
                value: 'Paused',
                dot: 'red',
            },
        },
    },
    pausedManual: {
        summary: {
            state: 'paused',
            account: {
                id: 7,
                status: 'frozen',
                frozenReason: 'manual',
                creditLimit: '50000.00',
                available: '47626.25',
                onHold: '0.00',
                used: '2373.75',
                paymentMethod: 'bankTransfer',
                mandate: null,
                hasBills: true,
                currentMonth: {
                    billMonth: '2026-12',
                    amount: '1836.00',
                    transactionCount: 3,
                    issueDate: '2027-01-01',
                    dueDate: '2027-01-05',
                },
                dueBill: {
                    id: 41,
                    billMonth: '2026-11',
                    totalAmount: '2373.75',
                    paidAmount: '0.00',
                    amountDue: '2373.75',
                    dueDate: '2026-12-05',
                    status: 'open',
                },
                pendingPayment: null,
                eligibleServices: ['bbps_utility_electricity', 'tbo_airline', 'ecommerce'],
            },
        },
        expect: {
            card: {
                tag: 'Paused',
                alert: 'warning',
                texts: [
                    'Postpaid is paused',
                    'Our team has paused Postpaid on your account. You can still view and pay your bills.',
                ],
                buttons: ['Contact support', 'View bills'],
            },
            header: {
                value: 'Paused',
                dot: 'red',
            },
        },
    },
};
