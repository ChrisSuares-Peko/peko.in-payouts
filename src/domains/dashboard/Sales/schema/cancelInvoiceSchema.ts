import * as Yup from 'yup';

import { CANCEL_REASON_OPTIONS, CANCEL_REMARK_MAX_LENGTH } from '../constants/cancelInvoice';

export const cancelDocumentSchema = Yup.object({
    reason: Yup.string()
        .oneOf(
            CANCEL_REASON_OPTIONS.map(option => option.value),
            'Please select a cancel reason'
        )
        .required('Please select a cancel reason'),
    remark: Yup.string()
        .trim()
        .max(
            CANCEL_REMARK_MAX_LENGTH,
            `Remark cannot exceed ${CANCEL_REMARK_MAX_LENGTH} characters`
        )
        .when('reason', {
            is: 'OTHER',
            then: schema => schema.required('Please enter a remark'),
            otherwise: schema => schema.optional(),
        }),
});
