import * as Yup from 'yup';

import { SAME_WITNESS } from '../utils/virtualOfficeForm';

export const virtualOfficeSchema = Yup.object().shape({
    businessApplicationId: Yup.string().required('Please select the business'),
    salutation: Yup.string().required('Please select a salutation'),
    authorizedPersonId: Yup.string().required('Please select the authorized person'),
    witness1Salutation: Yup.string().required('Please select a salutation'),
    witness1Id: Yup.string().required('Please select witness 1'),
    witness2Salutation: Yup.string().required('Please select a salutation'),
    witness2Id: Yup.string()
        .required('Please select witness 2')
        .test('distinct-witnesses', SAME_WITNESS, function distinct(value) {
            return !value || value !== this.parent.witness1Id;
        }),
    virtualOfficeState: Yup.string().required('Please select the virtual office state'),
});
