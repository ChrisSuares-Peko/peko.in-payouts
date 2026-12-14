import { Tooltip } from 'antd';

import { RowBucket } from '../../types';
import SparkleIcon from '../common/SparkleIcon';
import StatusPill from '../common/StatusPill';

export const SUGGESTED_NOTE =
    'Filled from your earlier exports. Review the highlighted fields before exporting.';

interface MappingStatusCellProps {
    bucket: RowBucket;
    suggested?: boolean;
}

const MappingStatusCell = ({ bucket, suggested = false }: MappingStatusCellProps) => {
    if (bucket === 'INFO') return <StatusPill tone="neutral" label="Listed only" />;
    if (bucket === 'NEEDS_MAPPING') return <StatusPill tone="warning" label="Needs mapping" />;
    if (suggested) {
        return (
            <Tooltip title={SUGGESTED_NOTE}>
                <span className="inline-flex">
                    <StatusPill
                        tone="accent"
                        label="Suggested"
                        icon={<SparkleIcon className="text-[#722ed1]" />}
                    />
                </span>
            </Tooltip>
        );
    }
    return <StatusPill tone="success" label="Ready" />;
};

export default MappingStatusCell;
