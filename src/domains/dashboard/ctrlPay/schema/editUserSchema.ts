import * as Yup from 'yup';

import { mobileField, personNameField, policyField } from './inviteUserSchema';

export interface EditUserValues {
    name: string;
    mobile: string;
    policyId: string | undefined;
}

export const editUserSchema = Yup.object().shape({
    name: personNameField,
    mobile: mobileField,
    policyId: policyField,
});
