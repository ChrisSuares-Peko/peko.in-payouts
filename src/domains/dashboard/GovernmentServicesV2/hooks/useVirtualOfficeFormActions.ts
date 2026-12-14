import { useState } from 'react';

import { useFormikContext } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { PeopleKycDocuments } from './usePeopleKycDocuments';
import { VirtualOfficeApplicationData } from './useVirtualOfficeApplicationData';
import { VendorServiceDocument, submitGovernmentServiceApplicationApi, uploadVendorServiceDocumentApi } from '../apis';
import { submitVirtualOfficeFilingApi } from '../apis/virtualOffice';
import { VirtualOfficeFormValues } from '../types/virtualOffice';
import { directorDisplayName, directorOptionValue } from '../utils/vendorDirector';
import { EMPTY_VIRTUAL_OFFICE_VALUES, FORM_STEP, REVIEW_STEP, isDocumentRequired, missingAuthorisedPersonFields } from '../utils/virtualOfficeForm';

const ALL_TOUCHED = Object.keys(EMPTY_VIRTUAL_OFFICE_VALUES).reduce<Record<string, boolean>>((acc, key) => ({ ...acc, [key]: true }), {});

export default function useVirtualOfficeFormActions(data: VirtualOfficeApplicationData, peopleDocuments: PeopleKycDocuments) {
    const dispatch = useAppDispatch();
    const { values, validateForm, setTouched, setErrors } = useFormikContext<VirtualOfficeFormValues>();
    const { userId, role, selectedService, applicationRowId, setCurrentStep, vendorDocuments, uploadedDocuments } = data;

    const [uploadingDocNids, setUploadingDocNids] = useState<Record<string, boolean>>({});
    const [documentErrors, setDocumentErrors] = useState<Record<string, string>>({});
    const [isReviewConfirmed, setIsReviewConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const toast = (description: string, variant: 'success' | 'error') => dispatch(showToast({ description, variant }));

    const handleFileSelect = (doc: VendorServiceDocument, file: File) => {
        if (!applicationRowId || !selectedService?.accessKey) return;
        const nid = String(doc.document_Nid);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            setUploadingDocNids((prev) => ({ ...prev, [nid]: true }));
            const uploaded = await uploadVendorServiceDocumentApi(
                userId,
                role,
                selectedService.accessKey,
                applicationRowId,
                doc.document_Nid,
                doc.doc_name,
                reader.result.split(',')[1],
                file.name
            );
            setUploadingDocNids((prev) => ({ ...prev, [nid]: false }));
            if (!uploaded) {
                toast(`Unable to upload ${doc.doc_name}. Please try again.`, 'error');
                return;
            }
            setDocumentErrors((prev) => {
                const next = { ...prev };
                delete next[nid];
                return next;
            });
            data.setUploadedDocuments((prev) => ({ ...prev, [nid]: { fileUrl: uploaded.fileUrl, fileName: file.name, docName: doc.doc_name } }));
            toast(`${doc.doc_name} uploaded successfully.`, 'success');
        };
        reader.readAsDataURL(file);
    };

    const saveDraft = async (step: number) => {
        if (!selectedService?.accessKey || !applicationRowId) return;
        await submitGovernmentServiceApplicationApi({
            userId,
            userType: role,
            accessKey: selectedService.accessKey,
            applicationId: applicationRowId,
            formData: { virtualOfficeForm: values, currentStep: step },
        });
    };

    // Doc §11.1 order: fields (A), authorised person's profile (B), then company documents (C) and partner KYC (D).
    const checkComplete = async (): Promise<boolean> => {
        const errors = await validateForm();
        if (Object.keys(errors).length > 0) {
            setTouched(ALL_TOUCHED, false);
            setErrors(errors);
            setCurrentStep(FORM_STEP);
            toast('Please fill the business information.', 'error');
            return false;
        }
        const authorised = data.directors.find((d, i) => directorOptionValue(d, i) === values.authorizedPersonId);
        const missingProfile = authorised ? missingAuthorisedPersonFields(authorised) : [];
        if (authorised && missingProfile.length > 0) {
            setTouched({ ...ALL_TOUCHED }, false);
            setErrors({ authorizedPersonId: `${directorDisplayName(authorised)}'s profile is missing ${missingProfile.join(', ')}.` });
            setCurrentStep(FORM_STEP);
            toast('Please fill the people information.', 'error');
            return false;
        }
        const missing = vendorDocuments.filter(
            (doc) => isDocumentRequired(doc, values.entityType) && !uploadedDocuments[String(doc.document_Nid)]
        );
        setDocumentErrors(missing.reduce<Record<string, string>>((acc, doc) => ({ ...acc, [String(doc.document_Nid)]: `Please upload the ${doc.doc_name}` }), {}));
        const hasPeopleDocuments = peopleDocuments.checkUploaded();
        if (missing.length > 0 || !hasPeopleDocuments) {
            setCurrentStep(FORM_STEP);
            toast('Please upload the missing documents.', 'error');
            return false;
        }
        return true;
    };

    // Doc §12: a valid form is saved even when documents are still missing.
    const handleContinue = async () => {
        const isComplete = await checkComplete();
        await saveDraft(isComplete ? REVIEW_STEP : FORM_STEP);
        if (!isComplete) return;
        setIsReviewConfirmed(false);
        setCurrentStep(REVIEW_STEP);
    };

    const handleSubmit = async () => {
        if (!applicationRowId || !isReviewConfirmed) return;
        if (!(await checkComplete())) return;
        setIsSubmitting(true);
        const result = await submitVirtualOfficeFilingApi(userId, role, applicationRowId, values);
        setIsSubmitting(false);
        if (!result) return;
        toast(result.message || 'Success! Your Application has been filed successfully.', 'success');
        data.navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            state: {
                application: {
                    id: result.applicationId ?? applicationRowId,
                    applicationId: null,
                    engagementId: data.engagementId,
                    status: 'COMPLETED',
                    paymentStatus: 'COMPLETED',
                    createdOn: new Date().toISOString(),
                    serviceName: selectedService?.name,
                    legalBusinessName: data.businessName,
                },
            },
        });
    };

    return {
        uploadingDocNids,
        documentErrors,
        isReviewConfirmed,
        setIsReviewConfirmed,
        isSubmitting,
        handleFileSelect,
        handleContinue,
        handleSubmit,
    };
}
