import { useState } from 'react';

import { Button, Flex, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';
import { Formik } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { submitGovernmentServiceApplicationApi } from '../apis';
import { submitEsiFilingApi, uploadEsiDocumentApi } from '../apis/esi';
import EsiDocumentsStep, { EsiDocumentUploadTarget } from '../components/esi/EsiDocumentsStep';
import EsiFormStep from '../components/esi/EsiFormStep';
import EsiReviewStep from '../components/esi/EsiReviewStep';
import RelationshipManagerCard from '../components/RelationshipManagerCard';
import StepProgress from '../components/StepProgress';
import useEsiApplicationData from '../hooks/useEsiApplicationData';
import { esiFormSchema } from '../schema';
import { EsiApplicantDetailsValues } from '../types';
import { EMPTY_ESI_VALUES, ESI_STEP_TITLES, getEsiRequiredDocuments } from '../utils/esiForm';

const { Title, Text } = Typography;

const EsiRegistrationForm = () => {
    const dispatch = useAppDispatch();
    const {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        engagementId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businessName,
        entityType,
        businessActivityOptions,
        isLoadingBusinessActivities,
        vendorDocuments,
        isLoadingVendorDocuments,
    } = useEsiApplicationData();

    const [isPreviewConfirmed, setIsPreviewConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadingDocument, setIsUploadingDocument] = useState<Record<string, boolean>>({});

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
                        Step {currentStep + 1} of {ESI_STEP_TITLES.length}: {ESI_STEP_TITLES[currentStep]}
                    </Text>
                </Flex>

                <StepProgress steps={ESI_STEP_TITLES} currentStep={currentStep} />

                <Formik<EsiApplicantDetailsValues>
                    initialValues={{ ...EMPTY_ESI_VALUES, ...initialValues }}
                    validationSchema={currentStep === 0 ? esiFormSchema : undefined}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    {({ values, validateForm, setTouched, setErrors, setFieldValue }) => {
                        const persistAndAdvance = async (nextStep: number) => {
                            if (selectedService?.accessKey && applicationRowId) {
                                await submitGovernmentServiceApplicationApi({
                                    userId,
                                    userType: role,
                                    accessKey: selectedService.accessKey,
                                    applicationId: applicationRowId,
                                    formData: { esiForm: values, currentStep: Math.min(nextStep, ESI_STEP_TITLES.length - 1) },
                                });
                            }
                            setCurrentStep(nextStep);
                        };

                        const handleNext = async () => {
                            const validationErrors = await validateForm();
                            if (Object.keys(validationErrors).length > 0) {
                                const touchedFields = Object.keys(EMPTY_ESI_VALUES).reduce<Record<string, boolean>>(
                                    (acc, key) => ({ ...acc, [key]: true }),
                                    {}
                                );
                                setTouched(touchedFields, false);
                                setErrors(validationErrors);
                                return;
                            }
                            await persistAndAdvance(currentStep + 1);
                        };

                        // Entity-based required documents must all be uploaded before the
                        // Documents step can advance.
                        const requiredDocuments = getEsiRequiredDocuments(vendorDocuments, entityType);
                        const missingMandatoryDocs = requiredDocuments
                            .filter((doc) => !values.documents[String(doc.document_Nid)]?.docUrl)
                            .map((doc) => doc.doc_name);

                        const handleDocumentsNext = async () => {
                            if (missingMandatoryDocs.length > 0) {
                                dispatch(
                                    showToast({
                                        description: `Please upload: ${missingMandatoryDocs.join(', ')}`,
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            await persistAndAdvance(currentStep + 1);
                        };

                        const handleDocumentFileSelect =
                            (target: EsiDocumentUploadTarget) => (file: RcFile) => {
                                const isAllowedType = ['image/jpeg', 'image/png', 'application/pdf'].includes(file.type);
                                if (!isAllowedType) return false;
                                const { key } = target;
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
                                    const uploaded = await uploadEsiDocumentApi(
                                        userId,
                                        role,
                                        selectedService.accessKey,
                                        base64,
                                        file.name,
                                        target.documentNid,
                                        target.docName,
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
                            const result = await submitEsiFilingApi(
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
                                        description: 'Unable to submit the ESI Registration application. Please try again.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            dispatch(showToast({ description: 'ESI Registration application submitted successfully.', variant: 'success' }));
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
                                <EsiReviewStep
                                    values={values}
                                    businessName={businessName || ''}
                                    isPreviewConfirmed={isPreviewConfirmed}
                                    onConfirmChange={setIsPreviewConfirmed}
                                    onBack={() => setCurrentStep(currentStep - 1)}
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
                                            <EsiDocumentsStep
                                                documents={values.documents}
                                                requiredDocuments={requiredDocuments}
                                                isLoadingDocuments={isLoadingVendorDocuments}
                                                isUploadingDocument={isUploadingDocument}
                                                onFileSelect={handleDocumentFileSelect}
                                                onRemove={handleDocumentRemove}
                                            />
                                        ) : (
                                            <EsiFormStep
                                                entityType={entityType}
                                                businessActivityOptions={businessActivityOptions}
                                                isLoadingBusinessActivities={isLoadingBusinessActivities}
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
                            </div>
                        );
                    }}
                </Formik>
            </div>
        </div>
    );
};

export default EsiRegistrationForm;
