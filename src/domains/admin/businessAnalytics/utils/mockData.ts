import { CancellationReason, ProfileGroup, SegmentInsight, SegmentRow } from '../types';

// Content for the parts the tech doc lists as "still to come" (no data recorded yet). Cancellation reasons
// show empty counts; Know our businesses and Segments sit behind the Coming soon overlay as plain grey
// placeholders, with no numbers.

export const cancellationReasonsPlaceholder: CancellationReason[] = [
    { key: 'A', label: 'Too expensive', count: null },
    { key: 'B', label: 'Missing a feature', count: null },
    { key: 'C', label: 'Moved to another provider', count: null },
    { key: 'D', label: 'Business closed', count: null },
];

export const profileGroupsPreview: ProfileGroup[] = [
    { key: 'lineOfBusiness', title: 'What they do', placeholderRows: 4 },
    { key: 'state', title: 'Where they are', placeholderRows: 4 },
    { key: 'size', title: 'How big they are', placeholderRows: 3 },
    {
        key: 'usage',
        title: 'How they use Peko',
        subtitle: 'How often they order · all time',
        info: 'How often each business orders on Peko, and how many pay for a plan.',
        placeholderRows: 6,
    },
];

export const segmentInsightsPreview: SegmentInsight[] = [
    { key: 'plus', label: 'Most Peko+ customers, by line of business' },
    { key: 'churn', label: 'Churns the most, by line of business' },
    { key: 'gmv', label: 'Most GMV, by line of business' },
];

export const segmentsPreview: SegmentRow[] = [
    { key: 'row1' },
    { key: 'row2' },
    { key: 'row3' },
    { key: 'row4' },
    { key: 'row5' },
];
