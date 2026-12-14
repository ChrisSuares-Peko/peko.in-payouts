import { Flex, Typography } from 'antd';

import { AccountBehaviour } from '../../../types/postpaid/accounts';
import { behaviourLine, reviewLine } from '../../../utils/postpaid/monthlyReview';

const { Text } = Typography;

type MonthlyReviewNoteProps = {
    behaviour: AccountBehaviour;
    pendingApprovalId: string | null;
};

const MonthlyReviewNote = ({ behaviour, pendingApprovalId }: MonthlyReviewNoteProps) => (
    <Flex vertical gap={4} className="mt-3 rounded-lg border border-borderDivider px-3 py-2.5">
        <Text className="text-xs font-medium uppercase text-muted">Monthly review</Text>
        <Text className="text-sm text-textBody">{behaviourLine(behaviour)}</Text>
        <Text className="text-sm text-textBody">
            {behaviour.latestReview
                ? reviewLine(behaviour.latestReview, pendingApprovalId)
                : 'Not reviewed yet. The review runs the day after each bill is issued and sends any limit change for approval.'}
        </Text>
    </Flex>
);

export default MonthlyReviewNote;
