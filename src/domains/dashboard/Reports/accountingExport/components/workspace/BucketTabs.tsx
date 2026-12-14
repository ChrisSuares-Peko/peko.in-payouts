import { Segmented } from 'antd';

import { BucketCounts, ExportBucket } from '../../types';
import { SEGMENTED_CLASS } from '../../utils/ui';

const BUCKET_LABELS: { value: ExportBucket; label: string; countKey: keyof BucketCounts }[] = [
    { value: 'ALL', label: 'All', countKey: 'all' },
    { value: 'READY', label: 'Ready to export', countKey: 'ready' },
    { value: 'NEEDS_MAPPING', label: 'Needs mapping', countKey: 'needsMapping' },
    { value: 'FAILED', label: 'Failed', countKey: 'failed' },
    { value: 'EXPORTED', label: 'Exported', countKey: 'exported' },
];

interface BucketTabsProps {
    value: ExportBucket;
    counts: BucketCounts;
    disabled?: boolean;
    onChange: (bucket: ExportBucket) => void;
}

const BucketTabs = ({ value, counts, disabled = false, onChange }: BucketTabsProps) => (
    <Segmented<ExportBucket>
        value={value}
        disabled={disabled}
        onChange={onChange}
        className={SEGMENTED_CLASS}
        options={BUCKET_LABELS.map(bucket => ({
            value: bucket.value,
            label: (
                <span className="inline-flex items-center gap-1.5">
                    {bucket.label}
                    <b className="rounded-full bg-black/5 px-1.5 text-xs font-normal">
                        {counts[bucket.countKey]}
                    </b>
                </span>
            ),
        }))}
    />
);

export default BucketTabs;
