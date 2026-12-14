import { Flex } from 'antd';
import { useNavigate } from 'react-router-dom';

import AccountContent from './AccountContent';
import ApplicationContent from './ApplicationContent';
import PausedContent from './PausedContent';
import PromoContent from './PromoContent';
import { PostpaidSummary, PostpaidSummaryBill } from '../../types';
import { applyLandingPath } from '../../utils/applicationMeta';

export type SummaryVariant = 'card' | 'popover';

type PostpaidSummaryContentProps = {
    summary: PostpaidSummary;
    variant: SummaryVariant;
    onNavigate?: () => void;
    onHide?: () => void;
    onPay?: (bill: PostpaidSummaryBill) => void;
};

const APPLICATION_STATES = ['draft', 'inReview', 'infoNeeded', 'approved'];

const PostpaidSummaryContent = ({
    summary,
    variant,
    onNavigate,
    onHide,
    onPay,
}: PostpaidSummaryContentProps) => {
    const navigate = useNavigate();
    const go = (path: string) => () => {
        onNavigate?.();
        navigate(path);
    };
    const pay = (bill: PostpaidSummaryBill) => () => {
        onNavigate?.();
        onPay?.(bill);
    };

    let content = null;
    if (summary.state === 'notApplied' && summary.promo) {
        content = (
            <PromoContent
                promo={summary.promo}
                variant={variant}
                onApply={go(applyLandingPath())}
                onHide={variant === 'card' ? onHide : undefined}
            />
        );
    } else if (APPLICATION_STATES.includes(summary.state) && summary.application) {
        content = (
            <ApplicationContent summary={summary} application={summary.application} go={go} />
        );
    } else if (summary.state === 'active' && summary.account) {
        content = <AccountContent account={summary.account} go={go} pay={pay} />;
    } else if (summary.state === 'paused' && summary.account) {
        content = <PausedContent account={summary.account} go={go} pay={pay} />;
    }

    return (
        <Flex vertical gap={variant === 'card' ? 16 : 14}>
            {content}
        </Flex>
    );
};

export default PostpaidSummaryContent;
