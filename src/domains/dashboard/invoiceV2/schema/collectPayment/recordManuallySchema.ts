import * as Yup from 'yup';

import { CASH_LIMIT_MESSAGE, exceedsCashLimit } from '../../utils/cashLimit';
import { withSpaceValidation } from '../../utils/yupHelpers';

export const recordManuallySchema = Yup.object().shape({
    amountPaid: Yup.string().trim().required('Amount paid is required'),
    paymentMethod: Yup.string()
        .required('Payment method is required')
        .test('cash-limit', CASH_LIMIT_MESSAGE, function cashLimit(method) {
            return !exceedsCashLimit(method, this.parent.amountPaid, this.parent.currency);
        }),
    paymentDate: Yup.string().nullable().required('Payment date is required'),
    referenceId: withSpaceValidation(Yup.string(), 'Reference ID'),
    notes: withSpaceValidation(Yup.string(), 'Notes'),
});
