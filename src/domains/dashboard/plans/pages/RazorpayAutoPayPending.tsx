import { useEffect } from 'react';

import { useNavigate, useSearchParams } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import RazorpayWaitMessage from '../components/razorpay/RazorpayWaitMessage';
import useRazorpayMandateStatus from '../hooks/useRazorpayMandateStatus';

const successUrl = () =>
    `${window.location.origin}/${paths.plans.index}/${paths.plans.paymentsuccess}?status=success`;

// Razorpay plan payment (auto-renewal signup or one-time annual): waits until the plan is active
const RazorpayAutoPayPending = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const paymentRefId = searchParams.get('ref');
    const kind = searchParams.get('kind') === 'ONE_TIME' ? 'ONE_TIME' : 'AUTO_PAY';
    const status = useRazorpayMandateStatus(paymentRefId, kind);

    useEffect(() => {
        if (!paymentRefId || status === 'FAILED') {
            navigate(`/${paths.plans.index}/${paths.plans.paymentFailure}`, { replace: true });
            return;
        }
        // Full page load, like the other plan success paths, so services are fetched fresh
        if (status === 'SUCCESS') window.location.assign(successUrl());
    }, [paymentRefId, status, navigate]);

    if (status === 'PROCESSING' || status === 'SUCCESS') {
        return <RazorpayWaitMessage waiting title="Payment received. Activating your plan…" />;
    }
    // Paid but activation failed: no retry here, a second attempt would charge again
    if (status === 'PAID_NOT_ACTIVATED') {
        return (
            <RazorpayWaitMessage
                waiting={false}
                title="We received your payment"
                description="We could not activate your purchase yet. Please do not pay again; our team will sort this out shortly. For help, contact reach@peko.one."
            />
        );
    }
    if (status === 'TIMED_OUT') {
        return (
            <RazorpayWaitMessage
                waiting={false}
                title="We haven’t received your payment confirmation yet"
                description="If you have completed the payment, your plan will be activated shortly and we will notify you."
            />
        );
    }
    return (
        <RazorpayWaitMessage
            waiting
            title="Confirming your payment"
            description="Keep this page open, it updates by itself."
        />
    );
};

export default RazorpayAutoPayPending;
