import { useEffect, useMemo, useState } from 'react';

import { Button, Flex, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';
import { Formik } from 'formik';
import * as Yup from 'yup';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { VendorDirector, VendorServiceDocument, submitGovernmentServiceApplicationApi } from '../apis';
import { submitPanFilingApi, uploadPanDocumentApi } from '../apis/pan';
import PanApplicationDetailsStep from '../components/pan/PanApplicationDetailsStep';
import PanDocumentsStep from '../components/pan/PanDocumentsStep';
import PanReviewStep from '../components/pan/PanReviewStep';
import RelationshipManagerCard from '../components/RelationshipManagerCard';
import StepProgress from '../components/StepProgress';
import AddVendorDirectorModal from '../components/vendorDirector/AddVendorDirectorModal';
import usePanApplicationData from '../hooks/usePanApplicationData';
import { panApplicantDetailsSchema } from '../schema';
import { PanApplicantDetailsValues, PanUploadedDocument } from '../types';
import { EMPTY_PAN_VALUES, PAN_SALUTATION_OPTIONS, PAN_STEP_TITLES, getPanRequiredDocuments } from '../utils/panForm';
import { directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../utils/vendorDirector';

const { Title, Text } = Typography;

const PanCardApplicationForm = () => {
    const dispatch = useAppDispatch();
    const {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        applicationNumber,
        engagementId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businessName,
        entityType,
        businessAddress,
        vendorDocuments,
        isLoadingVendorDocuments,
        directors,
        isLoadingDirectors,
        isSavingDirector,
        addDirector,
        gid,
    } = usePanApplicationData();

    const [isPreviewConfirmed, setIsPreviewConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadingDocument, setIsUploadingDocument] = useState<Record<string, boolean>>({});
    const [isDirectorModalOpen, setIsDirectorModalOpen] = useState(false);

    const directorOptions = directors.map((director, index) => ({
        label: directorDisplayName(director),
        value: directorOptionValue(director, index),
    }));

    // Filtered to the selected entity type (see getPanRequiredDocuments) — falls back to the
    // vendor's full list if that ever filters out everything, so the step can't go silently empty.
    const entityFilteredDocuments = getPanRequiredDocuments(vendorDocuments, entityType);
    const requiredDocuments =
        entityFilteredDocuments.length > 0 ? entityFilteredDocuments : vendorDocuments;
    // Skip the Documents step entirely when the vendor has no documents to upload for this
    // service — while vendorDocuments is still loading, assume the step exists so it isn't briefly
    // skipped before the real answer comes back.
    const hasDocumentsStep = isLoadingVendorDocuments || requiredDocuments.length > 0;

    // Built from the vendor's own document list (not a static shape), so every required doc gets
    // its own per-field error instead of one combined toast.
    const panDocumentsSchema = useMemo(
        () =>
            Yup.object().shape({
                documents: Yup.object().shape(
                    Object.fromEntries(
                        requiredDocuments.map((doc) => [
                            String(doc.document_Nid),
                            Yup.mixed()
                                .nullable()
                                .test(
                                    'required',
                                    `Please upload ${doc.doc_name}`,
                                    (value) => Boolean((value as PanUploadedDocument | null | undefined)?.docUrl)
                                ),
                        ])
                    )
                ),
            }),
        [requiredDocuments]
    );

    const getActiveValidationSchema = () => {
        if (currentStep === 0) return panApplicantDetailsSchema;
        if (currentStep === 1) return panDocumentsSchema;
        return undefined;
    };
    const stepTitles = hasDocumentsStep ? PAN_STEP_TITLES : PAN_STEP_TITLES.filter((_, i) => i !== 1);
    // currentStep keeps its original 0/1/2 numbering (Details/Documents/Review) even when the
    // Documents step is skipped — only the displayed step count/position collapses it out.
    const displayStep = hasDocumentsStep || currentStep === 0 ? currentStep : currentStep - 1;

    // A draft saved before this entity type's documents went empty (or saved while vendorDocuments
    // was still loading) can resume sitting on the now-skipped Documents step — bump it forward
    // once the real answer is in, rather than rendering a step that's no longer reachable by nav.
    useEffect(() => {
        if (!hasDocumentsStep && currentStep === 1) setCurrentStep(2);
    }, [hasDocumentsStep, currentStep, setCurrentStep]);

    if (isFetchingService) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    if (!selectedService) {
        navigate(`${paths.dashboard.governmentServices}/explore`);
        return null;
    }

    if (!hasCheckedDraft) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name}
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Step {displayStep + 1} of {stepTitles.length}: {stepTitles[displayStep]}
                    </Text>
                </Flex>

                <StepProgress steps={stepTitles} currentStep={displayStep} />

                <Formik<PanApplicantDetailsValues>
                    initialValues={{ ...EMPTY_PAN_VALUES, ...initialValues }}
                    validationSchema={getActiveValidationSchema()}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    {({ values, errors, touched, validateForm, setTouched, setErrors, setFieldValue }) => {
                        const onSelectDirector = (directorId: string) => {
                            const index = directors.findIndex((director, i) => directorOptionValue(director, i) === directorId);
                            if (index === -1) return;
                            const director = directors[index];
                            setFieldValue('authorizedPersonId', directorId);
                            setFieldValue('authorizedPerson', directorDisplayName(director));
                            const matchedSalutation = PAN_SALUTATION_OPTIONS.find((option) => option.value === director.salutation);
                            if (matchedSalutation) setFieldValue('salutation', matchedSalutation.value);
                        };

                        const handleSaveDirector = async (director: VendorDirector) => {
                            if (!gid || !applicationNumber) {
                                dispatch(showToast({ description: 'Please wait for business details to load.', variant: 'warning' }));
                                return;
                            }
                            const saved = await addDirector(director, gid, applicationNumber);
                            if (!saved?.peopleId) {
                                dispatch(showToast({ description: 'Unable to add the authorized person. Please try again.', variant: 'error' }));
                                return;
                            }
                            setFieldValue('authorizedPersonId', saved.peopleId);
                            setFieldValue('authorizedPerson', directorDisplayName(director));
                            const matchedSalutation = PAN_SALUTATION_OPTIONS.find((option) => option.value === director.salutation);
                            if (matchedSalutation) setFieldValue('salutation', matchedSalutation.value);
                            setIsDirectorModalOpen(false);
                        };

                        const persistAndAdvance = async (nextStep: number) => {
                            if (selectedService?.accessKey && applicationRowId) {
                                await submitGovernmentServiceApplicationApi({
                                    userId,
                                    userType: role,
                                    accessKey: selectedService.accessKey,
                                    applicationId: applicationRowId,
                                    formData: { panForm: values, currentStep: Math.min(nextStep, PAN_STEP_TITLES.length - 1) },
                                });
                            }
                            setCurrentStep(nextStep);
                        };

                        const handleNext = async () => {
                            const validationErrors = await validateForm();
                            if (Object.keys(validationErrors).length > 0) {
                                const touchedFields = Object.keys(EMPTY_PAN_VALUES).reduce<Record<string, boolean>>(
                                    (acc, key) => ({ ...acc, [key]: true }),
                                    {}
                                );
                                setTouched(touchedFields, false);
                                setErrors(validationErrors);
                                return;
                            }
                            await persistAndAdvance(hasDocumentsStep ? currentStep + 1 : currentStep + 2);
                        };

                        const handleDocumentsNext = async () => {
                            const validationErrors = await validateForm();
                            if (validationErrors.documents) {
                                setTouched(
                                    {
                                        documents: Object.fromEntries(
                                            requiredDocuments.map((doc) => [String(doc.document_Nid), true])
                                        ),
                                    },
                                    false
                                );
                                setErrors(validationErrors);
                                return;
                            }
                            await persistAndAdvance(currentStep + 1);
                        };

                        const documentErrors: Record<string, string> = Object.fromEntries(
                            requiredDocuments
                                .map((doc): [string, string] | null => {
                                    const key = String(doc.document_Nid);
                                    const isTouched = Boolean(
                                        (touched.documents as Record<string, boolean> | undefined)?.[key]
                                    );
                                    const message = (errors.documents as Record<string, string> | undefined)?.[key];
                                    return isTouched && message ? [key, message] : null;
                                })
                                .filter((entry): entry is [string, string] => entry !== null)
                        );

                        const handleDocumentFileSelect =
                            (doc: VendorServiceDocument) => (file: RcFile) => {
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
                                    setIsUploadingDocument((prev) => ({ ...prev, [key]: true }));
                                    const uploaded = await uploadPanDocumentApi(
                                        userId,
                                        role,
                                        selectedService.accessKey,
                                        base64,
                                        file.name,
                                        doc.document_Nid,
                                        doc.doc_name,
                                        applicationRowId
                                    );
                                    setIsUploadingDocument((prev) => ({ ...prev, [key]: false }));
                                    if (uploaded) {
                                        setFieldValue(`documents.${key}`, { docUrl: uploaded.fileUrl, fileName: file.name });
                                        dispatch(showToast({ description: 'Document uploaded successfully.', variant: 'success' }));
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

                        const handleSubmit = async () => {
                            if (!selectedService?.accessKey) return;
                            setIsSubmitting(true);
                            const result = await submitPanFilingApi(
                                userId,
                                role,
                                selectedService.accessKey,
                                { ...values, businessName },
                                applicationRowId
                            );
                            setIsSubmitting(false);
                            if (!result) {
                                dispatch(
                                    showToast({
                                        description: 'Unable to submit the PAN Card application. Please try again.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            dispatch(showToast({ description: 'PAN Card application submitted successfully.', variant: 'success' }));
                            navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                                state: {
                                    application: {
                                        id: result.applicationId,
                                        applicationId: null,
                                        engagementId,
                                        status: 'COMPLETED',
                                        paymentStatus: 'COMPLETED',
                                        createdOn: new Date().toISOString(),
                                        serviceName: selectedService.name,
                                        legalBusinessName: businessName,
                                    },
                                },
                            });
                        };

                        if (currentStep === 2) {
                            return (
                                <PanReviewStep
                                    values={values}
                                    businessName={businessName}
                                    entityType={entityType}
                                    businessAddress={businessAddress}
                                    isPreviewConfirmed={isPreviewConfirmed}
                                    onConfirmChange={setIsPreviewConfirmed}
                                    onEdit={(step) => setCurrentStep(step)}
                                    onBack={() => setCurrentStep(hasDocumentsStep ? currentStep - 1 : currentStep - 2)}
                                    onSubmit={handleSubmit}
                                    isSubmitting={isSubmitting}
                                />
                            );
                        }

                        return (
                            <div className="flex flex-col lg:flex-row gap-6 items-start">
                                <div className="flex-1 min-w-0 flex flex-col gap-5">
                                    <Flex
                                        vertical
                                        gap={20}
                                        className="p-6"
                                        style={{
                                            border: '1px solid #F0F0F0',
                                            backgroundColor: '#FFFFFF',
                                            borderRadius: 20,
                                            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                                        }}
                                    >
                                        {currentStep === 1 ? (
                                            <PanDocumentsStep
                                                documents={values.documents}
                                                requiredDocuments={requiredDocuments}
                                                isLoadingDocuments={isLoadingVendorDocuments}
                                                isUploadingDocument={isUploadingDocument}
                                                errors={documentErrors}
                                                onFileSelect={handleDocumentFileSelect}
                                                onRemove={handleDocumentRemove}
                                            />
                                        ) : (
                                            <PanApplicationDetailsStep
                                                directorOptions={directorOptions}
                                                isLoadingDirectors={isLoadingDirectors}
                                                onSelectDirector={onSelectDirector}
                                                onAddDirector={() => setIsDirectorModalOpen(true)}
                                            />
                                        )}
                                    </Flex>

                                    <Flex justify={currentStep === 1 ? 'space-between' : 'end'} gap={12}>
                                        {currentStep === 1 && (
                                            <Button danger size="large" className="!min-w-[140px]" onClick={() => setCurrentStep(currentStep - 1)}>
                                                Back
                                            </Button>
                                        )}
                                        <Button
                                            type="primary"
                                            danger
                                            size="large"
                                            className="!min-w-[140px]"
                                            onClick={currentStep === 1 ? handleDocumentsNext : handleNext}
                                        >
                                            Continue
                                        </Button>
                                    </Flex>
                                </div>

                                <aside className="w-full lg:w-[400px] shrink-0">
                                    <RelationshipManagerCard engagementId={engagementId} />
                                </aside>

                                <AddVendorDirectorModal
                                    isOpen={isDirectorModalOpen}
                                    isSaving={isSavingDirector}
                                    relationshipOptions={relationshipOptionsForEntityType(entityType)}
                                    userId={userId}
                                    role={role}
                                    onCancel={() => setIsDirectorModalOpen(false)}
                                    onSave={handleSaveDirector}
                                />
                            </div>
                        );
                    }}
                </Formik>
            </div>
        </div>
    );
};

export default PanCardApplicationForm;
