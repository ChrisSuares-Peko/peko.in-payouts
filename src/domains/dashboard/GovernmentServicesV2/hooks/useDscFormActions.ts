import { useState } from 'react';

import { useFormikContext } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { locationLookupApi, submitGovernmentServiceApplicationApi } from '../apis';
import { submitDscFilingApi } from '../apis/dsc';
import { DscPersonSnapshot } from '../types/dsc';
import { FORM_STEP, IdentityPath, REVIEW_STEP, missingPersonFields } from '../utils/dscForm';

interface Params {
    userId: number;
    role: string;
    accessKey?: string;
    applicationRowId: number | null;
    formKey: 'dscIndividualForm' | 'dscCompanyForm';
    setCurrentStep: (step: number) => void;
    // The person the people-field check (B) runs on — applicant or authorised person.
    person: DscPersonSnapshot;
    // From the paid variant; Company is always Indian.
    identityPath: IdentityPath;
    // Document check (C/D) for this form; marks what's missing and reports completeness.
    checkDocuments: () => boolean;
    // Called once the filing succeeds; the page then moves to the tracking view.
    onFiled: () => void;
}

// Shared by both DSC forms. Checks run in the docs' panel order (Individual §12.1, Company §10.1):
// form fields, then people fields, then documents. Valid answers are saved even while documents
// are missing (Individual §13, Company §11).
export default function useDscFormActions<T extends object>({
    userId,
    role,
    accessKey,
    applicationRowId,
    formKey,
    setCurrentStep,
    person,
    identityPath,
    checkDocuments,
    onFiled,
}: Params) {
    const dispatch = useAppDispatch();
    const { values, setFieldValue, validateForm, setTouched, setErrors } = useFormikContext<T>();
    const [isLookingUpPincode, setIsLookingUpPincode] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isReviewConfirmed, setIsReviewConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const toast = (description: string, variant: 'success' | 'error') => dispatch(showToast({ description, variant }));

    // A valid pin fills city, state and country; an unknown one leaves what the user typed.
    const handlePincodeChange = async (value: string) => {
        if (value.length < 5 || value.length > 6) return;
        setIsLookingUpPincode(true);
        const location = await locationLookupApi(userId, role, value);
        setIsLookingUpPincode(false);
        if (location?.city) setFieldValue('city', location.city);
        if (location?.state) setFieldValue('state', location.state);
        if (location?.country) setFieldValue('country', location.country);
    };

    const saveDraft = async (step: number) => {
        if (!accessKey || !applicationRowId) return false;
        setIsSaving(true);
        const saved = await submitGovernmentServiceApplicationApi({
            userId,
            userType: role,
            accessKey,
            applicationId: applicationRowId,
            formData: { [formKey]: values, currentStep: step },
        });
        setIsSaving(false);
        return Boolean(saved);
    };

    const handleContinue = async () => {
        const errors = await validateForm();
        if (Object.keys(errors).length > 0) {
            setTouched(Object.keys(errors).reduce((acc, key) => ({ ...acc, [key]: true }), {}), false);
            setErrors(errors);
            toast('Please fill the business information.', 'error');
            return;
        }
        if (!person.peopleId || missingPersonFields(person, identityPath).length > 0) {
            await saveDraft(FORM_STEP);
            toast('Please fill the people information.', 'error');
            return;
        }
        if (!checkDocuments()) {
            await saveDraft(FORM_STEP);
            toast('Please upload the missing documents.', 'error');
            return;
        }
        if (!(await saveDraft(REVIEW_STEP))) {
            toast('Unable to save the application. Please try again.', 'error');
            return;
        }
        setIsReviewConfirmed(false);
        setCurrentStep(REVIEW_STEP);
    };

    // A failed filing already shows the BE's error toast.
    const handleSubmit = async () => {
        if (!applicationRowId || !isReviewConfirmed) return;
        setIsSubmitting(true);
        const filed = await submitDscFilingApi(userId, role, applicationRowId, values);
        setIsSubmitting(false);
        if (!filed) return;
        toast('Your DSC application has been submitted.', 'success');
        onFiled();
    };

    return {
        isLookingUpPincode,
        isSaving,
        isSubmitting,
        isReviewConfirmed,
        setIsReviewConfirmed,
        handlePincodeChange,
        handleContinue,
        handleSubmit,
    };
}
