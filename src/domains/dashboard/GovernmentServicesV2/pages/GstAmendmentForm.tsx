import { useState } from 'react';

import { Button, Flex, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { VendorDirector, submitGovernmentServiceApplicationApi, submitGstAmendmentFilingApi } from '../apis';
import AmendmentDetailsStep from '../components/amendment/AmendmentDetailsStep';
import AmendmentReviewStep from '../components/amendment/AmendmentReviewStep';
import RelationshipManagerCard from '../components/RelationshipManagerCard';
import StepProgress from '../components/StepProgress';
import AddVendorDirectorModal from '../components/vendorDirector/AddVendorDirectorModal';
import useAmendmentApplicationData from '../hooks/useAmendmentApplicationData';
import { gstAmendmentDetailsSchema } from '../schema';
import { GstAmendmentValues } from '../types';
import {
    AMENDMENT_STEP_TITLES,
    EMPTY_AMENDMENT_VALUES,
    isGstAmendmentService,
} from '../utils/gstAmendmentForm';
import { directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../utils/vendorDirector';

const { Title, Text } = Typography;

// GST Amendment (service_id TBD — see utils/gstAmendmentForm.ts). 2-step wizard — Amendment
// Details, Review — same shape as GstCancellationForm.tsx and for the same reason: no real API
// layer yet to justify splitting handlers into their own hook at this size. The business this
// amends was already chosen pre-payment (see useAmendmentApplicationData's own comment); this page
// only displays it (Business Name) in the Review step, read-only.
const GstAmendmentForm = () => {
    const dispatch = useAppDispatch();
    const {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        engagementId,
        applicationRowId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        vendorBusiness,
        isFetchingBusiness,
        directors,
        isSavingDirector,
        addDirector,
        hsnSearchResults,
        isSearchingHsn,
        handleHsnSearch,
    } = useAmendmentApplicationData();

    const [isPreviewConfirmed, setIsPreviewConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAddDirectorModalOpen, setIsAddDirectorModalOpen] = useState(false);
    // Gates handleNext below — set by AmendmentDetailsStep's own GSTIN status check.
    const [isGstinVerified, setIsGstinVerified] = useState(false);

    const directorOptions = directors.map((director, index) => ({
        label: directorDisplayName(director),
        value: directorOptionValue(director, index),
    }));
    const relationshipOptions = relationshipOptionsForEntityType(vendorBusiness?.constitution || '');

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

    const businessName = vendorBusiness?.business_name || vendorBusiness?.trade_name || '';
    const isRevocation = isGstAmendmentService(selectedService.name);

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name} - Application
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Step {currentStep + 1} of {AMENDMENT_STEP_TITLES.length}:{' '}
                        {AMENDMENT_STEP_TITLES[currentStep]}
                    </Text>
                </Flex>

                <StepProgress steps={AMENDMENT_STEP_TITLES} currentStep={currentStep} />

                <Formik<GstAmendmentValues>
                    initialValues={initialValues}
                    validationSchema={
                        currentStep === 0 ? gstAmendmentDetailsSchema(isRevocation) : undefined
                    }
                    onSubmit={() => {}}
                >
                    {({ values, validateForm, setTouched, setErrors, setFieldValue }) => {
                        const selectDirectorById = (directorId: string) => {
                            const index = directors.findIndex(
                                (director, i) => directorOptionValue(director, i) === directorId
                            );
                            if (index === -1) return;
                            setFieldValue('selectedDirectorId', directorId);
                            setFieldValue('authorizedPerson', directorDisplayName(directors[index]));
                        };

                        const handleSaveDirector = async (director: VendorDirector) => {
                            if (!vendorBusiness) return;
                            const saved = await addDirector(
                                director,
                                String(vendorBusiness.gid),
                                vendorBusiness.application_id
                            );
                            if (!saved?.peopleId) {
                                dispatch(
                                    showToast({
                                        description: 'Unable to add the authorized person. Please try again.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            setFieldValue('selectedDirectorId', saved.peopleId);
                            setFieldValue(
                                'authorizedPerson',
                                [director.first_name, director.last_name].filter(Boolean).join(' ')
                            );
                            setIsAddDirectorModalOpen(false);
                        };

                        const handleNext = async () => {
                            const validationErrors = await validateForm();
                            if (Object.keys(validationErrors).length > 0) {
                                const touchedFields = Object.keys(EMPTY_AMENDMENT_VALUES).reduce<
                                    Record<string, boolean>
                                >((acc, key) => ({ ...acc, [key]: true }), {});
                                setTouched(touchedFields, false);
                                setErrors(validationErrors);
                                return;
                            }
                            if (currentStep === 0 && !isGstinVerified) {
                                dispatch(
                                    showToast({
                                        description:
                                            'Please enter a GSTIN with Active status before continuing.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            const nextStep = currentStep + 1;
                            // Saves progress under applicationData.amendmentForm (same generic
                            // applications/save endpoint every other GovernmentServicesV2 flow uses)
                            // so a later "Continue application" resumes here.
                            if (selectedService?.accessKey && applicationRowId) {
                                await submitGovernmentServiceApplicationApi({
                                    userId,
                                    userType: role,
                                    accessKey: selectedService.accessKey,
                                    applicationId: applicationRowId,
                                    formData: {
                                        amendmentForm: values,
                                        currentStep: nextStep,
                                    },
                                });
                            }
                            setCurrentStep(nextStep);
                        };

                        const handleSubmit = async () => {
                            if (!selectedService?.accessKey) return;
                            setIsSubmitting(true);
                            const result = await submitGstAmendmentFilingApi(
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
                                        description:
                                            'Unable to submit the amendment request. Please try again.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            dispatch(
                                showToast({
                                    description: 'Amendment request submitted successfully.',
                                    variant: 'success',
                                })
                            );
                            navigate(
                                `${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`,
                                {
                                    state: {
                                        application: {
                                            id: result.applicationId,
                                            applicationId: values.selectedVendorBusinessId,
                                            engagementId,
                                            status: 'COMPLETED',
                                            paymentStatus: 'COMPLETED',
                                            createdOn: new Date().toISOString(),
                                            serviceName: selectedService.name,
                                            legalBusinessName: businessName,
                                        },
                                    },
                                }
                            );
                        };

                        return (
                            <div className="flex flex-col lg:flex-row gap-6 items-start">
                                <div className="flex-1 min-w-0 flex flex-col gap-5">
                                    {currentStep === 1 ? (
                                        <AmendmentReviewStep
                                            values={values}
                                            businessName={businessName}
                                            isPreviewConfirmed={isPreviewConfirmed}
                                            onConfirmChange={setIsPreviewConfirmed}
                                            onEdit={step => {
                                                setCurrentStep(step);
                                                setIsPreviewConfirmed(false);
                                            }}
                                            onBack={() => setCurrentStep(currentStep - 1)}
                                            onSubmit={handleSubmit}
                                            isSubmitting={isSubmitting}
                                            isRevocation={isRevocation}
                                        />
                                    ) : (
                                        <Flex vertical gap={20}>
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
                                                {isFetchingBusiness ? (
                                                    <Skeleton active paragraph={{ rows: 3 }} />
                                                ) : (
                                                    <AmendmentDetailsStep
                                                        directorOptions={directorOptions}
                                                        isLoadingDirectors={isFetchingBusiness}
                                                        onSelectDirector={selectDirectorById}
                                                        onAddDirector={() => setIsAddDirectorModalOpen(true)}
                                                        hsnSearchResults={hsnSearchResults}
                                                        isSearchingHsn={isSearchingHsn}
                                                        onHsnSearch={handleHsnSearch}
                                                        isRevocation={isRevocation}
                                                        userId={userId}
                                                        role={role}
                                                        onGstinVerifiedChange={setIsGstinVerified}
                                                    />
                                                )}
                                            </Flex>

                                            <AddVendorDirectorModal
                                                isOpen={isAddDirectorModalOpen}
                                                isSaving={isSavingDirector}
                                                relationshipOptions={relationshipOptions}
                                                userId={userId}
                                                role={role}
                                                onCancel={() => setIsAddDirectorModalOpen(false)}
                                                onSave={handleSaveDirector}
                                            />

                                            <Flex justify="end" gap={12}>
                                                <Button
                                                    type="primary"
                                                    danger
                                                    size="large"
                                                    className="!min-w-[140px]"
                                                    onClick={handleNext}
                                                >
                                                    Next
                                                </Button>
                                            </Flex>
                                        </Flex>
                                    )}
                                </div>

                                {currentStep !== 1 && (
                                    <aside className="w-full lg:w-[400px] shrink-0 flex flex-col gap-6">
                                        <RelationshipManagerCard engagementId={engagementId} />
                                    </aside>
                                )}
                            </div>
                        );
                    }}
                </Formik>
            </div>
        </div>
    );
};

export default GstAmendmentForm;
