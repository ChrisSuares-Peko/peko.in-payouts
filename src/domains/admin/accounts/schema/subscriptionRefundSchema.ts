import * as Yup from 'yup';

export const subscriptionRefundSchema = (maxAmount: string) =>
    Yup.object().shape({
        refundAmount: Yup.number()
            .typeError('Refund amount must be a number')
            .required('Please enter the refund amount')
            .positive('Refund amount must be greater than 0')
            .max(Number(maxAmount), `Refund amount cannot exceed INR ${maxAmount}`),
    });
