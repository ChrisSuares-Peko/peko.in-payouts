import { useState } from 'react';

import { FormikErrors } from 'formik';
import { NavigateFunction } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { submitGovernmentServiceApplicationApi, submitTanFilingApi } from '../apis';
import { Service, TanFormValues } from '../types';
import { TanBusinessContext } from './useTanApplicationData';
import { EMPTY_TAN_VALUES } from '../utils/tanForm';

interface Params {
    values: TanFormValues;
    allPeople: { label: string; value: string }[];
    validateForm: () => Promise<FormikErrors<TanFormValues>>;
    setTouched: (touched: Record<string, boolean>, shouldValidate?: boolean) => void;
    setErrors: (errors: FormikErrors<TanFormValues>) => void;
    userId: number;
    role: string;
    selectedService: Service;
    applicationRowId: number | null;
    // Needed for the Smart Form's own people_id field — not part of TanFormValues (resolved/tracked
    // locally in TanFormBody.tsx since it isn't something the user types).
    authorizedPersonId: string;
    businessContext: TanBusinessContext;
    currentStep: number;
    setCurrentStep: (step: number) => void;
    navigate: NavigateFunction;
}

export default function useTanFormActions({
    values,
    allPeople,
    validateForm,
    setTouched,
    setErrors,
    userId,
    role,
    selectedService,
    applicationRowId,
    authorizedPersonId,
    businessContext,
    currentStep,
    setCurrentStep,
    navigate,
}: Params) {
    const dispatch = useAppDispatch();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleNext = async () => {
        const validationErrors = await validateForm();
        if (Object.keys(validationErrors).length > 0) {
            const touchedFields = Object.keys(EMPTY_TAN_VALUES).reduce<Record<string, boolean>>(
                (acc, key) => ({ ...acc, [key]: true }),
                {}
            );
            setTouched(touchedFields, false);
            setErrors(validationErrors);
            return;
        }
        if (selectedService?.accessKey && applicationRowId) {
            await submitGovernmentServiceApplicationApi({
                userId,
                userType: role,
                accessKey: selectedService.accessKey,
                applicationId: applicationRowId,
                formData: {
                    tanForm: values,
                    tanPeople: allPeople,
                    businessContext,
                    currentStep: currentStep + 1,
                },
            });
        }
        setCurrentStep(currentStep + 1);
    };

    const handleSubmit = async () => {
        if (!selectedService?.accessKey || !applicationRowId) return;
        setIsSubmitting(true);
        // Files the actual TAN Smart Form (purchase's submitTANFilingV2/buildTanSmartFormBody reads
        // these exact keys: peopleId, authorizedPerson, salutation, entityType, businessName,
        // dscAvailable, businessAddress) — it marks the application COMPLETED itself on success, so
        // there's no separate submitGovernmentServiceApplicationApi(status: 'COMPLETED') call here.
        const result = await submitTanFilingApi(
            userId,
            role,
            selectedService.accessKey,
            {
                peopleId: authorizedPersonId,
                authorizedPerson: values.authorizedPerson,
                salutation: values.salutation,
                entityType: businessContext.entityType,
                businessName: businessContext.businessName,
                dscAvailable: values.dscAvailable,
                businessAddress: businessContext.address,
            },
            applicationRowId
        );
        setIsSubmitting(false);
        if (!result) {
            dispatch(showToast({ description: 'Unable to submit the TAN application. Please try again.', variant: 'error' }));
            return;
        }
        dispatch(showToast({ description: 'TAN application submitted successfully.', variant: 'success' }));
        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            state: {
                application: {
                    id: applicationRowId,
                    status: 'COMPLETED',
                    paymentStatus: 'COMPLETED',
                    createdOn: new Date().toISOString(),
                    serviceName: selectedService.name,
                    legalBusinessName: businessContext.businessName,
                },
            },
        });
    };

    return { isSubmitting, handleNext, handleSubmit };
}
