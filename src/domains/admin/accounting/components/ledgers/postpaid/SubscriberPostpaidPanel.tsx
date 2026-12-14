import { Flex } from 'antd';
import { useSearchParams } from 'react-router-dom';

import PageTabs from '@src/domains/dashboard/corporateCards/components/common/PageTabs';

import PostpaidBillsTab from './PostpaidBillsTab';
import { POSTPAID_VIEWS, POSTPAID_VIEW_LABELS, PostpaidView } from './postpaidColumns';
import PostpaidStatementPanel from './PostpaidStatementPanel';
import PostpaidTransactionsTab from './PostpaidTransactionsTab';

const VIEW_PARAM = 'view';

const VIEWS = Object.values(POSTPAID_VIEWS) as PostpaidView[];

const viewOf = (value: string | null): PostpaidView =>
    VIEWS.find(view => view === value) || POSTPAID_VIEWS.transactions;

type SubscriberPostpaidPanelProps = {
    credentialId: string;
    subscriberName: string;
    range: { from: string; to: string };
};

const SubscriberPostpaidPanel = ({
    credentialId,
    subscriberName,
    range,
}: SubscriberPostpaidPanelProps) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const view = viewOf(searchParams.get(VIEW_PARAM));
    const props = { credentialId, subscriberName, range };

    return (
        <Flex vertical gap={16}>
            <PageTabs
                tabs={VIEWS.map(key => ({ key, label: POSTPAID_VIEW_LABELS[key] }))}
                activeKey={view}
                onChange={key => setSearchParams({ [VIEW_PARAM]: key }, { replace: true })}
            />
            {view === POSTPAID_VIEWS.transactions && <PostpaidTransactionsTab {...props} />}
            {view === POSTPAID_VIEWS.bills && <PostpaidBillsTab {...props} />}
            {view === POSTPAID_VIEWS.statement && <PostpaidStatementPanel {...props} />}
        </Flex>
    );
};

export default SubscriberPostpaidPanel;
