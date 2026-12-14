import { SetupStep } from '../../Reports/accountingExport/components/common/SetupSteps';
import { ConnectCopy, LockedCopy } from '../../Reports/accountingExport/utils/copy';
import { GuideContent } from '../../Reports/accountingExport/utils/guide';

export const CARD_SETUP_STEPS: SetupStep[] = [
    {
        title: 'Connect software',
        description: 'Sign in to your cloud accounting software and approve access.',
    },
    {
        title: 'Card account',
        description: 'Create the corporate card account in your books, or pick the one you use.',
    },
    { title: 'Map expenses', description: 'Pick the expense account for each card spend.' },
    { title: 'Export spends', description: 'Review the entries and send them in one click.' },
];

export const CARD_GUIDE: GuideContent = {
    title: 'Corporate cards accounting guide',
    subtitle: 'How card spends reach your books, and the questions finance teams ask most.',
    faq: [
        {
            key: 'what',
            question: 'What gets exported?',
            answer: 'Every settled corporate card spend in the date range, posted to your accounting software as an expense paid through the corporate card account. A refund to the card is posted as an expense refund linked to the original spend.',
        },
        {
            key: 'account',
            question: 'What is the corporate card account?',
            answer: 'One bank-type account in your books that represents the Peko corporate card. Peko can create it for you, or you pick the account you already use. Every spend is paid through it and every refund goes back into it, so per row you only pick the expense account; the card account is filled in on the other side. Use Change on the card account panel to swap it.',
        },
        {
            key: 'expense',
            question: 'What do I pick per row?',
            answer: 'Only the expense account the spend belongs to, plus optional vendor and GST details. Once a merchant is exported, the next spend at the same merchant arrives pre-filled; other merchants in the same category inherit the category mapping.',
        },
        {
            key: 'peko',
            question: 'Why are my Peko purchases missing here?',
            answer: 'Purchases made on Peko and paid with the corporate card are exported from Reports › Accounting Export like every other Peko transaction. Map their credit account to the corporate card account there, and keep this tab for spends made outside Peko.',
        },
        {
            key: 'topups',
            question: 'How do card top-ups get booked?',
            answer: 'A top-up is a Peko order, so it is exported from Reports › Accounting Export. Map its debit to the corporate card account and its credit to the bank account you paid from.',
        },
        {
            key: 'approval',
            question: 'What about spends still pending approval, or rejected ones?',
            answer: 'Every settled spend is listed, because the money has already left the card. Rejected spends carry a Rejected tag so you can book them to a recoverable account instead of an expense.',
        },
        {
            key: 'gst',
            question: 'Can I claim GST on card spends?',
            answer: 'Yes. Pick the tax, set the GST treatment and enter the merchant GSTIN on rows where you hold a tax invoice. Rows without tax post as plain expenses.',
        },
        {
            key: 'limit',
            question: 'Is there a limit on exports?',
            answer: 'Card spends share the export allowance of your plan with Reports › Accounting Export. Every exported row counts as one, across all connected software and organisations.',
        },
    ],
};

export const CARD_CONNECT_COPY: ConnectCopy = {
    title: 'Accounting Export',
    subtitle:
        'Connect your accounting software to post corporate card spends straight into your books.',
    steps: CARD_SETUP_STEPS,
    historyEmptyText: 'No card exports yet — connect a software above to get started.',
    guide: CARD_GUIDE,
};

export const CARD_LOCKED_COPY: LockedCopy = {
    tag: 'Not included in your current plan',
    title: 'Post every corporate card spend straight into your books',
    body: 'Accounting Export sends settled card spends — with the merchant, cardholder, category and GST details — into Zoho Books and other cloud accounting tools as expenses paid through your corporate card account. No more statements re-keyed by hand.',
    benefits: [
        'One card account, created for you',
        'Only the expense account to pick per spend',
        'Merchant and category mappings remembered',
        'Refunds linked to the original spend',
        'Cardholder and card on every entry',
        'GST details when you hold a tax invoice',
    ],
    steps: [
        {
            title: 'Connect your software',
            description: 'Sign in to Zoho Books and approve access — one time.',
        },
        {
            title: 'Set up the card account',
            description:
                'Create the corporate card account in your books, or pick the one you use.',
        },
        {
            title: 'Map and export',
            description: 'Pick the expense account per spend, review and send in one click.',
        },
    ],
};

export const CARD_TABLE_FOOTNOTE =
    'Only settled card spends and refunds are listed. Purchases made on Peko with the card are exported from Reports › Accounting Export.';

export const CARD_ACCOUNT_BLOCKED_REASON = 'Set up the corporate card account first';

export const CARD_CAPPED_NOTE =
    'Only the most recent 5,000 spends in this range are shown. Narrow the date range to see the rest.';

export const CARD_TABLE_SCROLL_X = 2720;
