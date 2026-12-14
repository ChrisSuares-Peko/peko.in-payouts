import { Tag, Tooltip } from 'antd';

const PlanSubscriptionTag = () => (
    <Tooltip title="Plan auto-pay, one-time annual plans and add-ons for this partner go through Razorpay.">
        <Tag className="m-0 mt-1 w-fit rounded-full border-0 bg-bgLightGray px-2 py-0.5 text-xs font-medium text-textGreyColor">
            Plan subscriptions
        </Tag>
    </Tooltip>
);

export default PlanSubscriptionTag;
