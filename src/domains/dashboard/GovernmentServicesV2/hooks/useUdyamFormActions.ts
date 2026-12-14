import { useState } from 'react';

import { FormikErrors, FormikTouched } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    VendorDirector,
    submitGovernmentServiceApplicationApi,
    submitTrademarkFilingApi,
} from '../apis';
import { updateUdyamBankAccountApi } from '../apis/udyam';
import { UdyamValues } from '../types';
import {
    UDYAM_STEP_FIELD_NAMES,
    UDYAM_STEP_TITLES,
    matchSalutation,
    sanitiseAadhaarName,
    sanitiseAadhaarNumber,
} from '../utils/udyamForm';
import { directorDisplayName, directorOptionValue } from '../utils/vendorDirector';

const LAST_STEP = UDYAM_STEP_TITLES.length - 1;

interface UseUdyamFormActionsParams {
    values: UdyamValues;
    setFieldValue: (field: string, value: unknown) => void;
    validateForm: () => Promise<FormikErrors<UdyamValues>>;
    setTouched: (touched: FormikTouched<UdyamValues>, shouldValidate?: boolean) => void;
    setErrors: (errors: FormikErrors<UdyamValues>) => void;
    userId: number;
    role: string;
    accessKey: string;
    applicationRowId: number | null;
    currentStep: number;
    setCurrentStep: (step: number) => void;
    // People on the vendor business — the Authorized Person picker's source.
    directors: VendorDirector[];
    // The business has no bank record, so Form 1 asked for one — it is written to the vendor on Continue.
    askForBank: boolean;
    onFiled: (applicationRowId: number, companyName: string) => void;
}

// The Formik-bound handlers behind UdyamFormBody — district lookups, the person/name/NIC
// cascades, and Continue. Kept as their own hook purely for readability, the same split
// useTrademarkFormActions uses: the body is "what is on screen", this is "what happens".
export default function useUdyamFormActions({
    values,
    setFieldValue,
    validateForm,
    setTouched,
    setErrors,
    userId,
    role,
    accessKey,
    applicationRowId,
    currentStep,
    setCurrentStep,
    directors,
    askForBank,
    onFiled,
}: UseUdyamFormActionsParams) {
    const dispatch = useAppDispatch();
    const [isSaving, setIsSaving] = useState(false);
    const handleNameChange = (value: string) => setFieldValue('nameAsPerAadhaar', sanitiseAadhaarName(value));

    const touchedForStep = (step: number): FormikTouched<UdyamValues> => {
        const flat = UDYAM_STEP_FIELD_NAMES[step].reduce((acc, key) => ({ ...acc, [key]: true }), {});
        // Nested blocks need their own keys marked, or Formik never shows their errors.
        if (step === 0) {
            const bankKeys = Object.keys(values.bank).reduce((acc, key) => ({ ...acc, [key]: true }), {});
            return { ...flat, bank: bankKeys };
        }
        if (step === 2) {
            const nicCodes = values.nicCodes.map(() => ({ activity: true, nic2: true, nic4: true, nic5: true }));
            return { ...flat, nicCodes } as FormikTouched<UdyamValues>;
        }
        if (step !== 1) return flat;
        const addressKeys = Object.keys(values.businessAddress).reduce((acc, key) => ({ ...acc, [key]: true }), {});
        return { ...flat, businessAddress: addressKeys, unitAddress: addressKeys };
    };

    const handleContinue = async () => {
        const validationErrors = await validateForm();
        if (Object.keys(validationErrors).length > 0) {
            setTouched(touchedForStep(currentStep), false);
            setErrors(validationErrors);
            // Doc section 10.1 check A.
            dispatch(showToast({ description: 'Please fill the business information.', variant: 'error' }));
            return;
        }

        const nextStep = Math.min(currentStep + 1, LAST_STEP);
        setIsSaving(true);
        // Write the entered bank record onto the business before moving on. On failure the
        // interceptor has already shown the vendor's reason (bad IFSC etc.), so just stay put.
        if (currentStep === 0 && askForBank) {
            const bankSaved = await updateUdyamBankAccountApi(userId, role, {
                vendorCatalogId: accessKey,
                applicationRowId,
                bank: values.bank,
            });
            if (!bankSaved) {
                setIsSaving(false);
                return;
            }
        }
        const saved = await submitGovernmentServiceApplicationApi({
            userId,
            userType: role,
            accessKey,
            applicationId: applicationRowId,
            formData: { udyamForm: values, udyamCurrentStep: nextStep },
        });
        setIsSaving(false);
        if (!saved) {
            dispatch(showToast({ description: 'Unable to save the application. Please try again.', variant: 'error' }));
            return;
        }

        setCurrentStep(nextStep);
    };

    // Doc §7 — picking a person fills Name (as per aadhaar card), the preview Aadhaar and the DOB
    // the Smart Form sends. The name is kept without the salutation, as the vendor's sample sends
    // it; the salutation has its own field. Also used to select someone straight after adding them.
    const applyDirector = (director: VendorDirector, directorId: string) => {
        const plainName = [director.first_name, director.middle_name, director.last_name].filter(Boolean).join(' ');
        const name = plainName || directorDisplayName(director);
        setFieldValue('authorisedPersonId', directorId);
        setFieldValue('authorisedPerson', name);
        setFieldValue('nameAsPerAadhaar', sanitiseAadhaarName(name));
        setFieldValue('authorisedPersonDob', director.dob ?? '');
        const salutation = matchSalutation(director.salutation);
        if (salutation) setFieldValue('salutation', salutation);
        if (director.aadhaar) setFieldValue('aadhaarNumber', sanitiseAadhaarNumber(director.aadhaar));
    };

    const handlePersonChange = (directorId: string) => {
        const index = directors.findIndex((director, i) => directorOptionValue(director, i) === directorId);
        if (index >= 0) applyDirector(directors[index], directorId);
    };

    // Preview step's Submit: saves the final draft, then files the Smart Form.
    const handleSubmitFiling = async () => {
        setIsSaving(true);
        const saved = await submitGovernmentServiceApplicationApi({
            userId,
            userType: role,
            accessKey,
            applicationId: applicationRowId,
            formData: { udyamForm: values, udyamCurrentStep: currentStep },
        });
        if (!saved) {
            setIsSaving(false);
            dispatch(showToast({ description: 'Unable to save the application. Please try again.', variant: 'error' }));
            return;
        }

        const filed = await submitTrademarkFilingApi(userId, role, accessKey, { udyamForm: values }, applicationRowId);
        setIsSaving(false);
        if (!filed) return;
        dispatch(
            showToast({ description: 'Your application has been filed successfully.', variant: 'success' })
        );
        onFiled(filed.applicationId, values.companyName);
    };

    return {
        isSaving,
        handleNameChange,
        handlePersonChange,
        applyDirector,
        handleContinue,
        handleSubmitFiling,
    };
}
