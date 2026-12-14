import { GuideContent } from './guide';
import { ACCOUNTING_EXPORT_STEPS, SetupStep } from '../components/common/SetupSteps';

export interface ConnectCopy {
    title: string;
    subtitle: string;
    steps: SetupStep[];
    historyEmptyText?: string;
    guide?: GuideContent;
}

export interface LockedStep {
    title: string;
    description: string;
}

export interface LockedCopy {
    tag: string;
    title: string;
    body: string;
    benefits: string[];
    steps: LockedStep[];
}

export const REPORTS_CONNECT_COPY: ConnectCopy = {
    title: 'Accounting Export',
    subtitle: 'Connect your accounting software to start exporting Peko transactions.',
    steps: ACCOUNTING_EXPORT_STEPS,
};

export const BENEFITS = [
    'Direct sync — no file uploads',
    'GST-ready vouchers & bills',
    'Map categories to your ledgers',
    'Invoices attached automatically',
    'Platform fee, cashback & refund rows',
    'Scheduled daily / weekly exports',
];

export const REPORTS_LOCKED_COPY: LockedCopy = {
    tag: 'Not included in your current plan',
    title: 'Send every transaction straight to your accounting software',
    body: 'Accounting Export pushes your Peko transactions — with GST details, invoices and receipts — into Zoho Books, QuickBooks, Xero and other cloud accounting tools as ready-to-post entries. No more downloading Excel files and re-keying them.',
    benefits: BENEFITS,
    steps: [
        {
            title: 'Connect your software',
            description: 'Sign in to Zoho Books, QuickBooks or Xero and approve access — one time.',
        },
        {
            title: 'Map categories to ledgers',
            description:
                'Tell us where Utility Payments, Travel, Shipment and other categories should be booked.',
        },
        {
            title: 'Export in one click',
            description:
                'Pick a date range, review the entries and send — or schedule it to run automatically.',
        },
    ],
};
