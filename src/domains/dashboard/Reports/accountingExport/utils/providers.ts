import quickbooksLogo from '@domains/dashboard/corporateCards/assets/quickbooks.png';
import zohoLogo from '@domains/dashboard/Sales/assets/icons/dashboard/zoho.svg';

import { ProviderSlug } from '../types';

export interface ProviderMeta {
    slug: ProviderSlug;
    name: string;
    letter: string;
    background: string;
    color: string;
    signIn: string;
    blurb: string;
    logo?: string;
    popular?: boolean;
}

export const PROVIDER_META: Record<ProviderSlug, ProviderMeta> = {
    'zoho-books': {
        slug: 'zoho-books',
        name: 'Zoho Books',
        letter: 'Z',
        background: '#E6F4FF',
        color: '#0958D9',
        signIn: 'Cloud · Sign in with Zoho',
        blurb: 'Exports as expenses with GST, vendors and your chart of accounts.',
        logo: zohoLogo,
        popular: true,
    },
    'quickbooks-online': {
        slug: 'quickbooks-online',
        name: 'QuickBooks Online',
        letter: 'Q',
        background: '#F6FFED',
        color: '#389E0D',
        signIn: 'Cloud · Sign in with Intuit',
        blurb: 'Exports as expenses and bill payments, matched to your chart of accounts.',
        logo: quickbooksLogo,
    },
    xero: {
        slug: 'xero',
        name: 'Xero',
        letter: 'X',
        background: '#E6FFFB',
        color: '#08979C',
        signIn: 'Cloud · Sign in with Xero',
        blurb: 'Exports as spend money transactions with receipts attached.',
    },
};

export const providerMeta = (slug: string): ProviderMeta =>
    PROVIDER_META[slug as ProviderSlug] ?? {
        slug: slug as ProviderSlug,
        name: slug,
        letter: slug.charAt(0).toUpperCase(),
        background: '#F5F5F5',
        color: '#475569',
        signIn: 'Cloud',
        blurb: '',
    };
