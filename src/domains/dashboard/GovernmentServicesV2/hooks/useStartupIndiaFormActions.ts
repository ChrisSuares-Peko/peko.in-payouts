import { useState } from 'react';

import { useFormikContext } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { StartupIndiaApplicationData } from './useStartupIndiaApplicationData';
import { StartupIndiaPeopleDocuments } from './useStartupIndiaPeopleDocuments';
import {
    VendorBusiness,
    VendorDirector,
    VendorServiceDocument,
    submitGovernmentServiceApplicationApi,
    uploadVendorServiceDocumentApi,
} from '../apis';
import { submitStartupIndiaFilingApi } from '../apis/startupIndia';
import { StartupIndiaFormValues } from '../types/startupIndia';
import { EMPTY_STARTUP_INDIA_VALUES, FORM_1_FIELDS, FORM_1_STEP, FORM_2_STEP, blockedAuthorizedRole, isDocumentRequired } from '../utils/startupIndiaForm';
import { SALUTATION_OPTIONS, directorDisplayName, directorOptionValue } from '../utils/vendorDirector';

const ALL_TOUCHED = Object.keys(EMPTY_STARTUP_INDIA_VALUES).reduce<Record<string, boolean>>((acc, key) => ({ ...acc, [key]: true }), {});

export default function useStartupIndiaFormActions(data: StartupIndiaApplicationData, peopleDocuments: StartupIndiaPeopleDocuments) {
    const dispatch = useAppDispatch();
    const { values, setFieldValue, validateForm, setTouched, setErrors } = useFormikContext<StartupIndiaFormValues>();
    const { userId, role, selectedService, applicationRowId, currentStep, setCurrentStep, directors, vendorDocuments, uploadedDocuments } = data;

    const [uploadingDocNids, setUploadingDocNids] = useState<Record<string, boolean>>({});
    const [documentErrors, setDocumentErrors] = useState<Record<string, string>>({});
    const [isDirectorModalOpen, setIsDirectorModalOpen] = useState(false);
    const [isReviewConfirmed, setIsReviewConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const toast = (description: string, variant: 'success' | 'error' | 'warning' | 'info') =>
        dispatch(showToast({ description, variant }));

    const onSelectBusiness = (business: VendorBusiness | undefined) => {
        if (!business) return;
        setFieldValue('entityType', business.constitution ?? '');
        setFieldValue('authorizedPersonId', '');
        setFieldValue('authorizedPerson', '');
        data.setBusinessName(business.business_name ?? '');
        data.loadDirectors(business.application_id);
    };

    const onSelectDirector = (directorId: string) => {
        const director = directors.find((d, i) => directorOptionValue(d, i) === directorId);
        const blockedRole = blockedAuthorizedRole(director?.relationship);
        if (blockedRole) {
            setFieldValue('authorizedPersonId', '');
            setFieldValue('authorizedPerson', '');
            toast(`Unable to choose ${blockedRole} as an authorized person`, 'error');
            return;
        }
        setFieldValue('authorizedPersonId', directorId);
        setFieldValue('authorizedPerson', director ? directorDisplayName(director) : '');
        if (director?.salutation && SALUTATION_OPTIONS.some((option) => option.value === director.salutation)) {
            setFieldValue('salutation', director.salutation);
        }
    };

    const handleSaveDirector = async (director: VendorDirector) => {
        if (!data.gid || !values.businessApplicationId) {
            toast('Please select a business first.', 'warning');
            return;
        }
        const saved = await data.addDirector(director, data.gid, values.businessApplicationId);
        if (!saved) {
            toast('Unable to add the director. Please try again.', 'error');
            return;
        }
        toast('Director added successfully.', 'success');
        setIsDirectorModalOpen(false);
        if (saved.peopleId && !blockedAuthorizedRole(director.relationship)) {
            setFieldValue('authorizedPersonId', saved.peopleId);
            setFieldValue('authorizedPerson', directorDisplayName(director));
        }
    };

    const handleFileSelect = (doc: VendorServiceDocument, file: File) => {
        if (!applicationRowId || !selectedService?.accessKey) return;
        const nid = String(doc.document_Nid);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            const base64 = reader.result.split(',')[1];
            setUploadingDocNids((prev) => ({ ...prev, [nid]: true }));
            const uploaded = await uploadVendorServiceDocumentApi(
                userId,
                role,
                selectedService.accessKey,
                applicationRowId,
                doc.document_Nid,
                doc.doc_name,
                base64,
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
            formData: { startupIndiaForm: values, currentStep: step },
        });
    };

    // Doc §10.1 order: fields (A), then documents (C). Lands the user on the step that needs fixing.
    const checkComplete = async (): Promise<boolean> => {
        const errors = await validateForm();
        if (Object.keys(errors).length > 0) {
            setTouched(ALL_TOUCHED, false);
            setErrors(errors);
            setCurrentStep(FORM_1_FIELDS.some((field) => field in errors) ? FORM_1_STEP : FORM_2_STEP);
            toast('Please fill the business information.', 'error');
            return false;
        }
        if (currentStep === FORM_1_STEP) return true;

        const missing = vendorDocuments.filter(
            (doc) => isDocumentRequired(doc, values.entityType) && !uploadedDocuments[String(doc.document_Nid)]
        );
        setDocumentErrors(missing.reduce<Record<string, string>>((acc, doc) => ({ ...acc, [String(doc.document_Nid)]: `Please upload the ${doc.doc_name}` }), {}));
        const hasPeopleDocuments = peopleDocuments.checkUploaded();
        if (missing.length > 0 || !hasPeopleDocuments) {
            setCurrentStep(FORM_2_STEP);
            toast('Please upload the missing documents.', 'error');
            return false;
        }
        return true;
    };

    const handleContinue = async () => {
        const isComplete = await checkComplete();
        await saveDraft(isComplete ? currentStep + 1 : currentStep);
        if (!isComplete) return;
        setIsReviewConfirmed(false);
        setCurrentStep(currentStep + 1);
    };

    const handleSubmit = async () => {
        if (!applicationRowId || !isReviewConfirmed) return;
        if (!(await checkComplete())) return;
        setIsSubmitting(true);
        const result = await submitStartupIndiaFilingApi(userId, role, applicationRowId, values);
        setIsSubmitting(false);
        if (!result) return;
        toast(result.message || 'Success! Your Application has been filed successfully.', 'success');
        data.navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            state: {
                application: {
                    id: result.applicationId ?? applicationRowId,
                    applicationId: null,
                    engagementId: data.engagementId,
                    // TrackingPage reads "filed" as COMPLETED.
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
        isDirectorModalOpen,
        setIsDirectorModalOpen,
        isReviewConfirmed,
        setIsReviewConfirmed,
        isSubmitting,
        onSelectBusiness,
        onSelectDirector,
        handleSaveDirector,
        handleFileSelect,
        handleContinue,
        handleSubmit,
    };
}
