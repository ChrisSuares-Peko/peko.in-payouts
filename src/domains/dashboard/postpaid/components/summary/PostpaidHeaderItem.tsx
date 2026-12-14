import { useEffect, useRef, useState } from 'react';

import { Divider, Grid, Popover } from 'antd';

import { POSTPAID_PROMO_ENABLED } from '@src/config-global';

import HeaderTrigger, { HeaderLoading } from './HeaderTrigger';
import PostpaidSummaryContent from './PostpaidSummaryContent';
import SummaryPayModal from './SummaryPayModal';
import usePostpaidSummary from '../../hooks/usePostpaidSummary';
import { SUMMARY_COLORS } from '../../utils/summaryMeta';

const POPOVER_WIDTH = 360;

const PostpaidHeaderItem = () => {
    const { lg, xl } = Grid.useBreakpoint();
    const { status, summary } = usePostpaidSummary();
    const [open, setOpen] = useState(false);
    const [payMonth, setPayMonth] = useState<string | null>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            setOpen(false);
            triggerRef.current?.focus();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    if (!lg) return null;
    const divider = <Divider type="vertical" className="h-10" />;

    if (!summary) {
        if (status === 'error') return null;
        return (
            <>
                <HeaderLoading />
                {divider}
            </>
        );
    }

    const promo = summary.state === 'notApplied';
    if (summary.state === 'hidden' || (promo && !POSTPAID_PROMO_ENABLED)) return null;

    const close = () => setOpen(false);

    return (
        <>
            <Popover
                trigger="click"
                placement="bottomRight"
                arrow
                open={open}
                onOpenChange={setOpen}
                styles={{
                    body: {
                        width: POPOVER_WIDTH,
                        padding: 16,
                        borderRadius: 12,
                        ...(promo ? { background: SUMMARY_COLORS.promoGradient } : {}),
                    },
                }}
                content={
                    <PostpaidSummaryContent
                        summary={summary}
                        variant="popover"
                        onNavigate={close}
                        onPay={bill => setPayMonth(bill.billMonth)}
                    />
                }
            >
                <HeaderTrigger
                    ref={triggerRef}
                    summary={summary}
                    open={open}
                    showLabel={Boolean(xl)}
                />
            </Popover>
            {divider}
            <SummaryPayModal billMonth={payMonth} onClose={() => setPayMonth(null)} />
        </>
    );
};

export default PostpaidHeaderItem;
