import { Typography } from 'antd';

import { ExpensePolicy } from '../../types/team';
import { limitText, merchantCategorySummary, thresholdText } from '../../utils/team';
import DetailRow from '../common/DetailRow';

const { Text } = Typography;

const PolicyPreview = ({ policy }: { policy: ExpensePolicy | undefined }) => {
    if (!policy) return null;
    return (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-borderCard p-4">
            <Text className="text-sm font-medium text-textHeadings">What {policy.name} allows</Text>
            <div className="grid grid-cols-2 gap-3">
                <DetailRow label="Per transaction" value={limitText(policy.perTransactionLimit)} />
                <DetailRow label="Per month" value={limitText(policy.monthlyLimit)} />
                <DetailRow label="Note needed above" value={thresholdText(policy.noteAbove)} />
                <DetailRow
                    label="Receipt needed above"
                    value={thresholdText(policy.receiptAbove)}
                />
            </div>
            <DetailRow label="Merchant categories" value={merchantCategorySummary(policy)} />
        </div>
    );
};

export default PolicyPreview;
