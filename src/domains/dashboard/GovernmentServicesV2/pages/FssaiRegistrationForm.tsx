import { useState } from 'react';

import { Button, Flex, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';
import { Formik } from 'formik';

import { parsePanHolder } from '@domains/dashboard/BusinessRegistration/utils/pan';
import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { VendorBusiness, VendorDirector, VendorServiceDocument, submitGovernmentServiceApplicationApi, verifyVendorPanApi } from '../apis';
import { FssaiFoodProduct, submitFssaiFilingApi, uploadFssaiDocumentApi } from '../apis/fssai';
import FssaiAddressInfoStep from '../components/fssai/FssaiAddressInfoStep';
import FssaiBusinessInfoStep from '../components/fssai/FssaiBusinessInfoStep';
import FssaiDocumentsStep from '../components/fssai/FssaiDocumentsStep';
import FssaiFoodProductModal from '../components/fssai/FssaiFoodProductModal';
import FssaiKindOfBusinessModal from '../components/fssai/FssaiKindOfBusinessModal';
import FssaiReviewStep from '../components/fssai/FssaiReviewStep';
import RelationshipManagerCard from '../components/RelationshipManagerCard';
import StepProgress from '../components/StepProgress';
import AddVendorDirectorModal from '../components/vendorDirector/AddVendorDirectorModal';
import useFssaiApplicationData from '../hooks/useFssaiApplicationData';
import { fssaiAddressInfoSchema, fssaiBusinessInfoSchema } from '../schema';
import { FssaiApplicantDetailsValues } from '../types';
import {
    EMPTY_FSSAI_VALUES,
    FSSAI_STEP_TITLES,
    getFssaiRequiredDocuments,
    isFssaiAddressProofDocument,
} from '../utils/fssaiForm';
import { directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../utils/vendorDirector';

const { Title, Text } = Typography;

// FSSAI Registration: Business Info, Address Info, Documents, then a Preview step
// (FssaiReviewStep) before filing — same shape as ESI Registration. FSSAI has the same
// vendor-business/payment step as Trademark Registration/IEC — ServiceDetail/ServiceCard route
// here only after that payment completes. Filing itself is a direct Smart Form submission from
// the Preview step's own Submit button — same as Trademark Registration/Objection, no OTP/email
// confirmation step (purchase's submitFssaiFilingV2/buildFssaiSmartFormBody).
const FssaiRegistrationForm = () => {
    const dispatch = useAppDispatch();
    const {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        gid,
        engagementId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businessName,
        setBusinessName,
        businesses,
        isLoadingBusinesses,
        kindOfBusinessRows,
        directors,
        isLoadingDirectors,
        isSavingDirector,
        loadDirectors,
        addDirector,
        selectedFoodProducts,
        setSelectedFoodProducts,
        foodProductSearchResults,
        isFoodSearching,
        searchFoodProducts,
        vendorDocuments,
        isLoadingVendorDocuments,
        stateOptions,
        isLoadingStates,
        districtOptions,
        isLoadingDistricts,
        loadDistricts,
        subDivisionOptions,
        isLoadingSubDivisions,
        loadSubDivisions,
        villageOptions,
        isLoadingVillages,
        loadVillages,
    } = useFssaiApplicationData();

    const [isKindOfBusinessModalOpen, setIsKindOfBusinessModalOpen] = useState(false);
    const [isFoodProductModalOpen, setIsFoodProductModalOpen] = useState(false);

    const [isDirectorModalOpen, setIsDirectorModalOpen] = useState(false);

    const [isPanVerifying, setIsPanVerifying] = useState(false);
    const [isPanVerified, setIsPanVerified] = useState(false);

    const [isSubmittingFiling, setIsSubmittingFiling] = useState(false);
    const [isPreviewConfirmed, setIsPreviewConfirmed] = useState(false);

    const [isUploadingDocument, setIsUploadingDocument] = useState<Record<string, boolean>>({});
    const [showDocErrors, setShowDocErrors] = useState(false);

    const businessOptions = businesses.map((b) => ({ label: b.business_name, value: String(b.application_id) }));
    const directorOptions = directors.map((director, index) => ({
        label: directorDisplayName(director),
        value: directorOptionValue(director, index),
    }));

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

    const openAddDirector = () => {
        setIsDirectorModalOpen(true);
    };

    // No schema on the Documents (step 2) or Preview (step 3) steps — Business/Address Info were
    // already validated to get here, and re-running either schema against the combined values
    // would just fail spuriously. Documents has its own imperative missing-doc gate instead, same
    // as ESI Registration's own handleDocumentsNext.
    let stepValidationSchema;
    if (currentStep === 0) stepValidationSchema = fssaiBusinessInfoSchema;
    else if (currentStep === 1) stepValidationSchema = fssaiAddressInfoSchema;

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name}
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Step {currentStep + 1} of {FSSAI_STEP_TITLES.length}: {FSSAI_STEP_TITLES[currentStep]}
                    </Text>
                </Flex>

                <StepProgress steps={FSSAI_STEP_TITLES} currentStep={currentStep} />

                <Formik<FssaiApplicantDetailsValues>
                    initialValues={{ ...EMPTY_FSSAI_VALUES, ...initialValues }}
                    validationSchema={stepValidationSchema}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    {({ values, validateForm, setTouched, setErrors, setFieldValue }) => {
                        // Same mechanism as Trademark's applyBusinessToValues / IEC's own Business
                        // dropdown — picking a business prefills Entity Type (still editable after)
                        // and the business name shown in the preview. Also loads that business's
                        // own vendor directors (View Business) for the Authorized Person picker
                        // below — a different business means a different directors pool, so any
                        // previously picked person is cleared.
                        const onSelectBusiness = (business: VendorBusiness | undefined) => {
                            if (!business) return;
                            setFieldValue('entityType', business.constitution ?? '');
                            setFieldValue('authorizedPersonId', '');
                            setFieldValue('authorizedPerson', '');
                            setBusinessName(business.business_name ?? '');
                            loadDirectors(business.application_id);
                        };

                        const onSelectDirector = (directorId: string) => {
                            const director = directors.find((d, index) => directorOptionValue(d, index) === directorId);
                            setFieldValue('authorizedPersonId', directorId);
                            setFieldValue('authorizedPerson', director ? directorDisplayName(director) : '');
                        };

                        const handleSaveDirector = async (director: VendorDirector) => {
                            if (!gid || !values.businessApplicationId) {
                                dispatch(showToast({ description: 'Please select a business first.', variant: 'warning' }));
                                return;
                            }
                            const saved = await addDirector(director, gid, values.businessApplicationId);
                            if (!saved) {
                                dispatch(showToast({ description: 'Unable to add the director. Please try again.', variant: 'error' }));
                                return;
                            }
                            dispatch(showToast({ description: 'Director added successfully.', variant: 'success' }));
                            setIsDirectorModalOpen(false);
                            if (saved.peopleId) {
                                setFieldValue('authorizedPersonId', saved.peopleId);
                                setFieldValue('authorizedPerson', directorDisplayName(director));
                            }
                        };

                        // Same PAN-details lookup used elsewhere in Gov Services V2
                        // (useServiceDetailActions.ts's handleVerifyPan / BusinessRegistration's
                        // PanField.tsx) — verifyVendorPanApi/parsePanHolder, rather than FSSAI's own
                        // boolean-only verify-pan, so a successful check surfaces the PAN holder's
                        // actual name instead of a plain "verified" toast.
                        const onPanChange = async (pan: string) => {
                            if (pan.length !== 10) {
                                setIsPanVerified(false);
                                return;
                            }
                            setIsPanVerifying(true);
                            const res = await verifyVendorPanApi(userId, role, pan);
                            setIsPanVerifying(false);
                            const holder = res ? parsePanHolder(res) : null;
                            setIsPanVerified(Boolean(holder));
                            const successDescription = holder?.fullName ? `PAN verified — ${holder.fullName}` : 'PAN verified successfully';
                            dispatch(
                                showToast({
                                    description: holder ? successDescription : 'PAN could not be verified. Please enter a valid PAN.',
                                    variant: holder ? 'success' : 'error',
                                })
                            );
                        };

                        const onSelectState = (stateId: string) => {
                            const matched = stateOptions.find((opt) => opt.id === stateId);
                            setFieldValue('stateId', stateId);
                            setFieldValue('state', matched?.name ?? '');
                            setFieldValue('districtId', '');
                            setFieldValue('district', '');
                            setFieldValue('subDivisionId', '');
                            setFieldValue('subDivision', '');
                            setFieldValue('villageId', '');
                            setFieldValue('village', '');
                            loadDistricts(stateId);
                        };

                        const onSelectDistrict = (districtId: string) => {
                            const matched = districtOptions.find((opt) => opt.id === districtId);
                            setFieldValue('districtId', districtId);
                            setFieldValue('district', matched?.name ?? '');
                            setFieldValue('subDivisionId', '');
                            setFieldValue('subDivision', '');
                            setFieldValue('villageId', '');
                            setFieldValue('village', '');
                            loadSubDivisions(districtId);
                        };

                        const onSelectSubDivision = (subDivisionId: string) => {
                            const matched = subDivisionOptions.find((opt) => opt.id === subDivisionId);
                            setFieldValue('subDivisionId', subDivisionId);
                            setFieldValue('subDivision', matched?.name ?? '');
                            setFieldValue('villageId', '');
                            setFieldValue('village', '');
                            loadVillages(subDivisionId);
                        };

                        const onSelectVillage = (villageId: string) => {
                            const matched = villageOptions.find((opt) => opt.id === villageId);
                            setFieldValue('villageId', villageId);
                            setFieldValue('village', matched?.name ?? '');
                        };

                        // Preview step's own Submit — files the Smart Form directly (no OTP/email
                        // confirmation step) and marks the application COMPLETED, same as
                        // Trademark Registration/Objection's own Submit.
                        const handleSubmitFiling = async () => {
                            if (!selectedService?.accessKey) return;
                            setIsSubmittingFiling(true);
                            const result = await submitFssaiFilingApi(
                                userId,
                                role,
                                selectedService.accessKey,
                                { ...values },
                                applicationRowId
                            );
                            setIsSubmittingFiling(false);
                            if (!result) {
                                dispatch(
                                    showToast({
                                        description: 'Unable to submit the FSSAI application. Please try again.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            dispatch(showToast({ description: 'FSSAI application submitted successfully.', variant: 'success' }));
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

                        const persistAndAdvance = async (nextStep: number) => {
                            if (selectedService?.accessKey && applicationRowId) {
                                await submitGovernmentServiceApplicationApi({
                                    userId,
                                    userType: role,
                                    accessKey: selectedService.accessKey,
                                    applicationId: applicationRowId,
                                    formData: { fssaiForm: values, currentStep: Math.min(nextStep, FSSAI_STEP_TITLES.length - 1) },
                                });
                            }
                            setCurrentStep(nextStep);
                        };

                        const handleNext = async () => {
                            const validationErrors = await validateForm();
                            if (Object.keys(validationErrors).length > 0) {
                                const touchedFields = Object.keys(EMPTY_FSSAI_VALUES).reduce<Record<string, boolean>>(
                                    (acc, key) => ({ ...acc, [key]: true }),
                                    {}
                                );
                                setTouched(touchedFields, false);
                                setErrors(validationErrors);
                                return;
                            }

                            if (currentStep === 0 && values.filingMethod === 'Tatkal' && !isPanVerified) {
                                dispatch(showToast({ description: 'PAN could not be verified. Please enter a valid PAN.', variant: 'error' }));
                                return;
                            }

                            await persistAndAdvance(currentStep + 1);
                        };

                        // Doc "FSSAI Document Rules" §4 — entity-type-mandatory subset of the
                        // vendor's own service-documents list, same getFssaiRequiredDocuments
                        // matching ESI Registration's own getEsiRequiredDocuments uses.
                        const requiredDocuments = getFssaiRequiredDocuments(vendorDocuments, values.entityType);
                        // Business Place Proof's 3 catalog synonyms are one requirement, satisfied by
                        // uploading any one of them — not all 3 (see isFssaiAddressProofDocument).
                        const addressProofDocs = requiredDocuments.filter((doc) => isFssaiAddressProofDocument(doc.doc_name));
                        const otherRequiredDocuments = requiredDocuments.filter((doc) => !isFssaiAddressProofDocument(doc.doc_name));
                        const isAddressProofUploaded = addressProofDocs.some(
                            (doc) => values.documents[String(doc.document_Nid)]?.docUrl
                        );
                        const missingMandatoryDocNames = [
                            ...otherRequiredDocuments
                                .filter((doc) => !values.documents[String(doc.document_Nid)]?.docUrl)
                                .map((doc) => doc.doc_name),
                            ...(addressProofDocs.length > 0 && !isAddressProofUploaded ? ['Business Place Proof'] : []),
                        ];

                        const handleDocumentsNext = async () => {
                            if (missingMandatoryDocNames.length > 0) {
                                setShowDocErrors(true);
                                return;
                            }
                            await persistAndAdvance(currentStep + 1);
                        };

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
                                    const uploaded = await uploadFssaiDocumentApi(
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

                        return (
                            <div className="flex flex-col lg:flex-row gap-6 items-start">
                                <div className="flex-1 min-w-0 flex flex-col gap-5">
                                    {currentStep === 3 ? (
                                        <FssaiReviewStep
                                            values={values}
                                            businessName={businessName}
                                            kindOfBusinessRows={kindOfBusinessRows}
                                            selectedFoodProducts={selectedFoodProducts}
                                            isPreviewConfirmed={isPreviewConfirmed}
                                            onConfirmChange={setIsPreviewConfirmed}
                                            onEdit={(step) => {
                                                setCurrentStep(step);
                                                setIsPreviewConfirmed(false);
                                            }}
                                            onBack={() => setCurrentStep(currentStep - 1)}
                                            isSubmitting={isSubmittingFiling}
                                            onSubmit={handleSubmitFiling}
                                        />
                                    ) : (
                                        <>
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
                                                {(() => {
                                                    if (currentStep === 0) {
                                                        return (
                                                            <FssaiBusinessInfoStep
                                                                businessOptions={businessOptions}
                                                                businesses={businesses}
                                                                isLoadingBusinesses={isLoadingBusinesses}
                                                                onSelectBusiness={onSelectBusiness}
                                                                directorOptions={directorOptions}
                                                                isLoadingDirectors={isLoadingDirectors}
                                                                onSelectDirector={onSelectDirector}
                                                                onAddDirector={openAddDirector}
                                                                selectedKindOfBusinessIds={values.kindOfBusinessIds}
                                                                kindOfBusinessRows={kindOfBusinessRows}
                                                                onOpenKindOfBusiness={() => setIsKindOfBusinessModalOpen(true)}
                                                                selectedFoodProducts={selectedFoodProducts}
                                                                onOpenFoodProducts={() => setIsFoodProductModalOpen(true)}
                                                                onRemoveFoodProduct={(productId) => {
                                                                    const next = selectedFoodProducts.filter(
                                                                        (p) => p.id !== productId
                                                                    );
                                                                    setSelectedFoodProducts(next);
                                                                    setFieldValue(
                                                                        'foodProductIds',
                                                                        next.map((p) => p.id)
                                                                    );
                                                                }}
                                                                filingMethod={values.filingMethod}
                                                                isPanVerifying={isPanVerifying}
                                                                isPanVerified={isPanVerified}
                                                                onPanChange={onPanChange}
                                                            />
                                                        );
                                                    }
                                                    if (currentStep === 1) {
                                                        return (
                                                            <FssaiAddressInfoStep
                                                                stateId={values.stateId}
                                                                stateOptions={stateOptions}
                                                                isLoadingStates={isLoadingStates}
                                                                onSelectState={onSelectState}
                                                                districtId={values.districtId}
                                                                districtOptions={districtOptions}
                                                                isLoadingDistricts={isLoadingDistricts}
                                                                onSelectDistrict={onSelectDistrict}
                                                                subDivisionId={values.subDivisionId}
                                                                subDivisionOptions={subDivisionOptions}
                                                                isLoadingSubDivisions={isLoadingSubDivisions}
                                                                onSelectSubDivision={onSelectSubDivision}
                                                                villageId={values.villageId}
                                                                villageOptions={villageOptions}
                                                                isLoadingVillages={isLoadingVillages}
                                                                onSelectVillage={onSelectVillage}
                                                            />
                                                        );
                                                    }
                                                    return (
                                                        <FssaiDocumentsStep
                                                            documents={values.documents}
                                                            requiredDocuments={requiredDocuments}
                                                            isLoadingDocuments={isLoadingVendorDocuments}
                                                            isUploadingDocument={isUploadingDocument}
                                                            showErrors={showDocErrors}
                                                            onFileSelect={handleDocumentFileSelect}
                                                            onRemove={handleDocumentRemove}
                                                        />
                                                    );
                                                })()}
                                            </Flex>

                                            <Flex justify="space-between" gap={12}>
                                                {currentStep > 0 && (
                                                    <Button
                                                        danger
                                                        size="large"
                                                        className="!min-w-[140px]"
                                                        onClick={() => setCurrentStep(currentStep - 1)}
                                                    >
                                                        Back
                                                    </Button>
                                                )}
                                                <Button
                                                    type="primary"
                                                    danger
                                                    size="large"
                                                    className="!min-w-[140px] !ml-auto"
                                                    onClick={currentStep === 2 ? handleDocumentsNext : handleNext}
                                                >
                                                    Continue
                                                </Button>
                                            </Flex>
                                        </>
                                    )}
                                </div>

                                {currentStep !== 3 && (
                                    <aside className="w-full lg:w-[400px] shrink-0 flex flex-col gap-6">
                                        <RelationshipManagerCard engagementId={engagementId} />
                                    </aside>
                                )}

                                <FssaiKindOfBusinessModal
                                    open={isKindOfBusinessModalOpen}
                                    selectedIds={values.kindOfBusinessIds}
                                    rows={kindOfBusinessRows}
                                    onClose={() => setIsKindOfBusinessModalOpen(false)}
                                    onConfirm={(ids) => setFieldValue('kindOfBusinessIds', ids)}
                                />

                                <FssaiFoodProductModal
                                    open={isFoodProductModalOpen}
                                    selectedProducts={selectedFoodProducts}
                                    searchResults={foodProductSearchResults}
                                    isSearching={isFoodSearching}
                                    onSearch={searchFoodProducts}
                                    onClose={() => setIsFoodProductModalOpen(false)}
                                    onConfirm={(products: FssaiFoodProduct[]) => {
                                        setSelectedFoodProducts(products);
                                        setFieldValue(
                                            'foodProductIds',
                                            products.map((p) => p.id)
                                        );
                                    }}
                                />

                                <AddVendorDirectorModal
                                    isOpen={isDirectorModalOpen}
                                    isSaving={isSavingDirector}
                                    relationshipOptions={relationshipOptionsForEntityType(values.entityType)}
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

export default FssaiRegistrationForm;
