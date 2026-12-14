import type { ReactNode } from 'react';

export type StatCardItem = {
    id: string;
    label: string;
    value: string;
    bgColor: string;
    icon: string;
    growthPercent?: number | null;
    // Optional ⓘ explanation next to the label.
    tooltip?: ReactNode;
};

export type InvoiceType = 'DOMESTIC' | 'INTERNATIONAL';
