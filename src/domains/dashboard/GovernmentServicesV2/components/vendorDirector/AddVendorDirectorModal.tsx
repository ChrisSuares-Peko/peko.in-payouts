import { Button, Modal } from 'antd';
import dayjs from 'dayjs';
import { Formik } from 'formik';
import * as Yup from 'yup';

import AddVendorDirectorFields, { AddDirectorFormValues, panRegex } from './AddVendorDirectorFields';
import { VendorDirector } from '../../apis';

const EMPTY_DIRECTOR_FORM: AddDirectorFormValues = {
    nationality: '',
    pan: '',
    passportNumber: '',
    citizenship: '',
    residency: '',
    relationship: '',
    firstName: '',
    lastName: '',
    salutation: '',
    dob: '',
    qualification: '',
    occupation: '',
    email: '',
    mobile: '',
};

const isForeign = (nationality: string) => nationality === 'foreign';

const directorSchema = Yup.object().shape({
    nationality: Yup.string().required('Please select the nationality'),
    pan: Yup.string().when('nationality', {
        is: isForeign,
        then: (schema) => schema,
        otherwise: (schema) =>
            schema
                .required('Please enter the PAN')
                .test('pan', 'Enter a valid PAN (e.g. ABCDE1234F)', (value) => panRegex.test((value ?? '').trim().toUpperCase())),
    }),
    // Same rule as Business Registration's personSchema — foreign passports vary in format.
    passportNumber: Yup.string().when('nationality', {
        is: isForeign,
        then: (schema) =>
            schema.required('Please enter the passport number').matches(/^[A-Za-z0-9]{6,12}$/, 'Please enter a valid passport number'),
        otherwise: (schema) => schema,
    }),
    citizenship: Yup.string().when('nationality', {
        is: isForeign,
        then: (schema) => schema.required('Please select the country of citizenship'),
        otherwise: (schema) => schema,
    }),
    residency: Yup.string().required('Please select the country of residence'),
    relationship: Yup.string().required('Please select the promoter type'),
    firstName: Yup.string().required('Please enter the first name'),
    lastName: Yup.string().required('Please enter the last name'),
    salutation: Yup.string().required('Please select a salutation'),
    dob: Yup.string()
        .required('Please select the date of birth')
        .test('min-age', 'Person must be at least 18 years old', (value) =>
            value ? dayjs().diff(dayjs(value, 'DD-MM-YYYY'), 'year') >= 18 : false
        ),
    qualification: Yup.string().required('Please select the qualification'),
    occupation: Yup.string().required('Please select the occupation'),
    email: Yup.string().required('Please enter the email address').email('Please enter a valid email address'),
    mobile: Yup.string()
        .required('Please enter the mobile number')
        .matches(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit mobile number starting with 6–9'),
});

interface AddVendorDirectorModalProps {
    isOpen: boolean;
    isSaving: boolean;
    relationshipOptions: { label: string; value: string }[];
    userId?: number;
    role?: string;
    // Hides Nationality and locks it to Indian (as Business Registration does for OPC).
    indianOnly?: boolean;
    onCancel: () => void;
    onSave: (director: VendorDirector) => void;
}

const AddVendorDirectorModal = ({
    isOpen,
    isSaving,
    relationshipOptions,
    userId,
    role,
    indianOnly,
    onCancel,
    onSave,
}: AddVendorDirectorModalProps) => {
    const handleSubmit = (formValues: AddDirectorFormValues) => {
        const foreign = isForeign(formValues.nationality);
        onSave({
            salutation: formValues.salutation,
            first_name: formValues.firstName,
            last_name: formValues.lastName,
            dob: dayjs(formValues.dob, 'DD-MM-YYYY').format('YYYY-MM-DD'),
            qualification: formValues.qualification,
            occupation: formValues.occupation,
            relationship: formValues.relationship,
            email: formValues.email,
            mobile: formValues.mobile,
            isd_code: '91',
            residency: formValues.residency,
            // Business Registration sends INDIA for an Indian; the vendor keys the KYC checklist off this.
            ...(foreign
                ? { passport_number: formValues.passportNumber.trim().toUpperCase(), citizenship: formValues.citizenship }
                : { pan: formValues.pan.trim().toUpperCase(), citizenship: 'INDIA' }),
        });
    };

    return (
        <Modal title="Add Management Information" open={isOpen} onCancel={onCancel} footer={null} destroyOnClose width={640}>
            <Formik<AddDirectorFormValues>
                initialValues={indianOnly ? { ...EMPTY_DIRECTOR_FORM, nationality: 'indian' } : EMPTY_DIRECTOR_FORM}
                validationSchema={directorSchema}
                onSubmit={handleSubmit}
            >
                {({ submitForm }) => (
                    <>
                        <AddVendorDirectorFields relationshipOptions={relationshipOptions} userId={userId} role={role} indianOnly={indianOnly} />
                        <div className="flex justify-between gap-3 mt-2">
                            <Button onClick={onCancel}>Cancel</Button>
                            <Button type="primary" loading={isSaving} onClick={submitForm}>
                                Add
                            </Button>
                        </div>
                    </>
                )}
            </Formik>
        </Modal>
    );
};

export default AddVendorDirectorModal;
