import { useState } from 'react';

import { RcFile } from 'antd/es/upload';
import { FormikErrors } from 'formik';
import { NavigateFunction } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { VendorServiceDocument, submitGovernmentServiceApplicationApi } from '../apis';
import { submitPtFilingApi, uploadPtDocumentApi } from '../apis/pt';
import { PtApplicationValues, Service } from '../types';
import {
    EMPTY_PT_VALUES,
    PT_BUSINESS_PLACE_PROOF_DOC_NAMES,
    clearPtChennaiFields,
    ptConstitutionDocumentForEntityType,
} from '../utils/ptForm';

interface UsePtFormActionsParams {
    values: PtApplicationValues;
    setFieldValue: (
        field: string,
        value: unknown,
        shouldValidate?: boolean
    ) => Promise<void | FormikErrors<PtApplicationValues>>;
    validateForm: () => Promise<FormikErrors<PtApplicationValues>>;
    setTouched: (touched: Record<string, boolean>, shouldValidate?: boolean) => void;
    setErrors: (errors: FormikErrors<PtApplicationValues>) => void;
    userId: number;
    role: string;
    selectedService: Service;
    applicationRowId: number | null;
    engagementId: string | null;
    vendorApplicationId: string | number | null;
    entityType: string;
    businessName: string;
    isChennai: boolean;
    vendorDocuments: VendorServiceDocument[];
    currentStep: number;
    setCurrentStep: (step: number) => void;
    navigate: NavigateFunction;
}

// Step-navigation (Main -> Documents -> Review & Submit), document upload, and final filing — same
// split useGstFormActions.ts/useCancellationApplicationData.ts draw between page data and form
// actions.
export default function usePtFormActions({
    values,
    setFieldValue,
    validateForm,
    setTouched,
    setErrors,
    userId,
    role,
    selectedService,
    applicationRowId,
    engagementId,
    vendorApplicationId,
    entityType,
    businessName,
    isChennai,
    vendorDocuments,
    currentStep,
    setCurrentStep,
    navigate,
}: UsePtFormActionsParams) {
    const dispatch = useAppDispatch();
    const [isSubmittingFiling, setIsSubmittingFiling] = useState(false);

    const persistAndAdvance = async (nextStep: number, nextValues: PtApplicationValues) => {
        if (selectedService?.accessKey && applicationRowId) {
            await submitGovernmentServiceApplicationApi({
                userId,
                userType: role,
                accessKey: selectedService.accessKey,
                applicationId: applicationRowId,
                formData: { ptForm: nextValues, currentStep: nextStep },
            });
        }
        setCurrentStep(nextStep);
    };

    const touchAllAndReport = (validationErrors: FormikErrors<PtApplicationValues>) => {
        const touchedFields = Object.keys(EMPTY_PT_VALUES).reduce<Record<string, boolean>>(
            (acc, key) => ({ ...acc, [key]: true }),
            {}
        );
        setTouched(touchedFields, false);
        setErrors(validationErrors);
    };

    // Step 0 -> 1 (Main -> Documents). §12 — Chennai-only values are cleared before the draft is
    // stored whenever the loaded district isn't Chennai.
    const handleNext = async () => {
        const validationErrors = await validateForm();
        if (Object.keys(validationErrors).length > 0) {
            touchAllAndReport(validationErrors);
            return;
        }
        await persistAndAdvance(currentStep + 1, clearPtChennaiFields(values, isChennai));
    };

    // §10.2 — the constitution paper matching this business's entity type, plus (if the vendor's
    // own checklist includes one) a business-place-proof document — the only two things the
    // missing-document check actually demands; every other configured row stays optional.
    const constitutionDocName = ptConstitutionDocumentForEntityType(entityType);
    const constitutionDoc = constitutionDocName
        ? vendorDocuments.find(doc => doc.doc_name === constitutionDocName)
        : undefined;
    const placeProofDocs = vendorDocuments.filter(doc =>
        PT_BUSINESS_PLACE_PROOF_DOC_NAMES.includes(doc.doc_name)
    );
    const requiredDocNames = constitutionDoc ? [constitutionDoc.doc_name] : [];

    const isDocUploaded = (doc: VendorServiceDocument) =>
        Boolean(values.documents[String(doc.document_Nid)]?.docUrl);

    const missingConstitutionDoc = Boolean(constitutionDoc) && !isDocUploaded(constitutionDoc!);
    const missingPlaceProof = placeProofDocs.length > 0 && !placeProofDocs.some(isDocUploaded);

    // Step 1 -> 2 (Documents -> Review). Imperative check, not a Formik/Yup schema — same reason
    // ESI/PF's own Documents step gates Continue this way: which documents are mandatory depends on
    // the loaded entity type, not on a field Formik itself owns.
    const handleDocumentsNext = async () => {
        if (missingConstitutionDoc || missingPlaceProof) {
            dispatch(
                showToast({
                    description: 'Please upload the missing documents.',
                    variant: 'error',
                })
            );
            return;
        }
        await persistAndAdvance(currentStep + 1, values);
    };

    const [isUploadingDocument, setIsUploadingDocument] = useState<Record<string, boolean>>({});

    const handleDocumentFileSelect = (doc: VendorServiceDocument) => (file: RcFile) => {
        const isAllowedType = ['image/jpeg', 'image/png', 'application/pdf'].includes(file.type);
        if (!isAllowedType) return false;
        const key = String(doc.document_Nid);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            const base64 = reader.result.split(',')[1];

            if (!selectedService?.accessKey) {
                dispatch(
                    showToast({
                        description: 'Unable to upload the document. Please try again.',
                        variant: 'error',
                    })
                );
                return;
            }
            setIsUploadingDocument(prev => ({ ...prev, [key]: true }));
            const uploaded = await uploadPtDocumentApi(
                userId,
                role,
                selectedService.accessKey,
                base64,
                file.name,
                doc.document_Nid,
                doc.doc_name,
                applicationRowId
            );
            setIsUploadingDocument(prev => ({ ...prev, [key]: false }));
            if (uploaded) {
                setFieldValue(`documents.${key}`, { docUrl: uploaded.fileUrl, fileName: file.name });
                dispatch(
                    showToast({ description: 'Document uploaded successfully.', variant: 'success' })
                );
            } else {
                setFieldValue(`documents.${key}`, null);
                dispatch(
                    showToast({
                        description: 'Unable to upload the document. Please try again.',
                        variant: 'error',
                    })
                );
            }
        };
        reader.readAsDataURL(file);
        return false;
    };

    const handleDocumentRemove = (key: string) => {
        setFieldValue(`documents.${key}`, null);
    };

    // Step 2 (Review & Submit)'s Submit — files the Smart Form and marks the application
    // COMPLETED. §13.2's email-code confirmation isn't backed by any generic endpoint yet (see
    // apis/pt.ts's own comment) — this files directly on confirmation, same as GST
    // Registration/Cancellation/Amendment.
    const handleSubmitFiling = async () => {
        if (!selectedService?.accessKey) return;

        const validationErrors = await validateForm();
        if (Object.keys(validationErrors).length > 0) {
            touchAllAndReport(validationErrors);
            return;
        }

        setIsSubmittingFiling(true);
        const result = await submitPtFilingApi(
            userId,
            role,
            selectedService.accessKey,
            { ...values, businessName, entityType },
            applicationRowId
        );
        setIsSubmittingFiling(false);
        if (!result) {
            dispatch(
                showToast({
                    description: 'Unable to submit the Professional Tax application. Please try again.',
                    variant: 'error',
                })
            );
            return;
        }
        dispatch(
            showToast({
                description: 'Professional Tax application submitted successfully.',
                variant: 'success',
            })
        );

        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            state: {
                application: {
                    id: result.applicationId,
                    applicationId: vendorApplicationId,
                    engagementId,
                    status: 'COMPLETED',
                    paymentStatus: 'COMPLETED',
                    createdOn: new Date().toISOString(),
                    serviceName: selectedService.name,
                    serviceId: selectedService.serviceId,
                    legalBusinessName: businessName,
                },
            },
        });
    };

    return {
        handleNext,
        handleDocumentsNext,
        requiredDocNames,
        isUploadingDocument,
        handleDocumentFileSelect,
        handleDocumentRemove,
        isSubmittingFiling,
        handleSubmitFiling,
    };
}
