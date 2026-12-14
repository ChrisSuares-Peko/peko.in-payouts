export const DEMO_VIDEO_URL = 'https://youtu.be/yqbsDDGdkh8';

export interface GuideFaq {
    key: string;
    question: string;
    answer: string;
}

export interface GuideContent {
    title: string;
    subtitle: string;
    faq: GuideFaq[];
}

export const GUIDE_FAQ: GuideFaq[] = [
    {
        key: 'what',
        question: 'What gets exported?',
        answer: 'Every successful Peko payment in the date range. The service amount goes to Zoho Books as an expense, the platform fee as a second expense when there is one, and cashback as other income into your bank account. A refund is posted as an expense refund against the original expense.',
    },
    {
        key: 'suggested',
        question: 'What does Suggested mean?',
        answer: 'The row was filled for you: from the mapping you saved the last time you exported that service, or from the original transaction for a refund. The filled fields are highlighted. Check them, change anything, then export. Editing a field clears the suggestion mark.',
    },
    {
        key: 'statuses',
        question: 'What do the statuses mean?',
        answer: 'Ready: everything needed is filled in. Needs mapping: pick the missing accounts or fix the highlighted field. Exported: posted to Zoho Books, hover for the Zoho reference. Failed: Zoho Books refused it, click the info icon to read why, fix the row and Retry. Listed only: shown for your records, nothing is posted, for example a cashback reversal.',
    },
    {
        key: 'accounts',
        question: 'Which accounts can I pick?',
        answer: 'The debit side can be any account. The credit side must be a bank, credit card or cash account, because that is where the money left. On money-in rows such as cashback or refunds the sides swap. Added an account or vendor in Zoho Books? Press Sync chart to see it here.',
    },
    {
        key: 'refunds',
        question: 'How are refunds handled?',
        answer: 'Export the original transaction first. The refund row then fills itself from that export, with the same accounts and tax, and posts as an expense refund linked to the original. Until the original is exported the refund stays blank.',
    },
    {
        key: 'gst',
        question: 'GST treatment, GSTIN and reverse charge',
        answer: 'Registered business needs the vendor GSTIN. Switch on reverse charge when the vendor did not charge GST and you account for it yourself; a tax must then be picked. Amounts are sent tax inclusive, except under reverse charge.',
    },
    {
        key: 'organisation',
        question: 'What happens when I switch organisation or account?',
        answer: 'Mappings, rules and export history are kept per Zoho Books organisation. Connect a different organisation and the table starts fresh for it; switch back later and that organisation’s own mappings and statuses return.',
    },
    {
        key: 'limit',
        question: 'Is there a limit on exports?',
        answer: 'That depends on your plan. Some plans include a number of exports per subscription period; every row you export counts as one, across all connected software and organisations. The connection card shows how many you have used. Plans with no number set are unlimited.',
    },
    {
        key: 'files',
        question: 'Can I still download Excel or CSV?',
        answer: 'Yes. File downloads stay under the Transactions tab. Accounting Export posts straight into your accounting software instead.',
    },
];

export const REPORTS_GUIDE: GuideContent = {
    title: 'Accounting Export guide',
    subtitle: 'A short walkthrough and the questions corporates ask most.',
    faq: GUIDE_FAQ,
};

const YOUTUBE_ID =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/;
const VIMEO_ID = /vimeo\.com\/(?:video\/)?(\d+)/;
const FILE_VIDEO = /\.(mp4|webm|ogg)(\?.*)?$/i;

export type GuideVideo = { kind: 'iframe' | 'video'; src: string };

export const toEmbed = (url: string | null | undefined): GuideVideo | null => {
    const value = (url || '').trim();
    if (!value) return null;
    const youtube = value.match(YOUTUBE_ID);
    if (youtube) return { kind: 'iframe', src: `https://www.youtube.com/embed/${youtube[1]}` };
    const vimeo = value.match(VIMEO_ID);
    if (vimeo) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}` };
    if (FILE_VIDEO.test(value)) return { kind: 'video', src: value };
    return { kind: 'iframe', src: value };
};
