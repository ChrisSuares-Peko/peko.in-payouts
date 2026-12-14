import { useState } from 'react';

import { Button, Flex, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';
import { Formik } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { VendorBusiness, VendorDirector, VendorServiceDocument, submitGovernmentServiceApplicationApi } from '../apis';
import { FssaiFoodProduct, uploadFssaiDocumentApi } from '../apis/fssai';
import { submitFssaiLicenseFilingApi } from '../apis/fssaiLicense';
import FssaiAddressInfoStep from '../components/fssai/FssaiAddressInfoStep';
import FssaiFoodProductModal from '../components/fssai/FssaiFoodProductModal';
import FssaiKindOfBusinessModal from '../components/fssai/FssaiKindOfBusinessModal';
import FssaiLicenseBusinessInfoStep from '../components/fssaiLicense/FssaiLicenseBusinessInfoStep';
import FssaiLicenseDocumentsStep from '../components/fssaiLicense/FssaiLicenseDocumentsStep';
import FssaiLicenseReviewStep from '../components/fssaiLicense/FssaiLicenseReviewStep';
import RelationshipManagerCard from '../components/RelationshipManagerCard';
import StepProgress from '../components/StepProgress';
import AddVendorDirectorModal from '../components/vendorDirector/AddVendorDirectorModal';
import useFssaiLicenseApplicationData from '../hooks/useFssaiLicenseApplicationData';
import { fssaiAddressInfoSchema, fssaiLicenseBusinessInfoSchema } from '../schema';
import { FssaiLicenseApplicantDetailsValues } from '../types';
import { EMPTY_FSSAI_LICENSE_VALUES, FSSAI_LICENSE_STEP_TITLES, getFssaiLicenseRequiredDocuments } from '../utils/fssaiLicenseForm';
import { directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../utils/vendorDirector';

const { Title, Text } = Typography;

// FSSAI Central License is its own vendor service (own catalog row, own filing API) — kept as its
// own page rather than branching inside one shared form, even though its steps below are the same
// BusinessInfo/AddressInfo/Documents/Review components FssaiStateLicenseForm also uses.
const FssaiCentralLicenseForm = () => {
    const dispatch = useAppDispatch();
    const {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        licenseType,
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
    } = useFssaiLicenseApplicationData();

    const [isKindOfBusinessModalOpen, setIsKindOfBusinessModalOpen] = useState(false);
    const [isFoodProductModalOpen, setIsFoodProductModalOpen] = useState(false);

    const [isDirectorModalOpen, setIsDirectorModalOpen] = useState(false);

    const [isSubmittingFiling, setIsSubmittingFiling] = useState(false);
    const [isPreviewConfirmed, setIsPreviewConfirmed] = useState(false);

    const [isUploadingDocument, setIsUploadingDocument] = useState<Record<string, boolean>>({});
    const [showDocErrors, setShowDocErrors] = useState(false);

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

    let stepValidationSchema;
    if (currentStep === 0) stepValidationSchema = fssaiLicenseBusinessInfoSchema;
    else if (currentStep === 1) stepValidationSchema = fssaiAddressInfoSchema;

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name}
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Step {currentStep + 1} of {FSSAI_LICENSE_STEP_TITLES.length}: {FSSAI_LICENSE_STEP_TITLES[currentStep]}
                    </Text>
                </Flex>

                <StepProgress steps={FSSAI_LICENSE_STEP_TITLES} currentStep={currentStep} />

                <Formik<FssaiLicenseApplicantDetailsValues>
                    initialValues={{ ...EMPTY_FSSAI_LICENSE_VALUES, ...initialValues }}
                    validationSchema={stepValidationSchema}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    {({ values, validateForm, setTouched, setErrors, setFieldValue }) => {
                        const onSelectBusiness = (business: VendorBusiness | undefined) => {
                            if (!business) return;
                            setFieldValue('businessApplicationId', String(business.application_id));
                            setFieldValue('entityType', business.constitution ?? '');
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

                        const handleSubmitFiling = async () => {
                            if (!selectedService?.accessKey) return;
                            setIsSubmittingFiling(true);
                            const result = await submitFssaiLicenseFilingApi(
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
                                        description: 'Unable to submit the FSSAI License application. Please try again.',
                                        variant: 'error',
                                    })
                                );
                                return;
                            }
                            dispatch(showToast({ description: 'FSSAI License application submitted successfully.', variant: 'success' }));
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
                                    formData: { fssaiLicenseForm: values, currentStep: Math.min(nextStep, FSSAI_LICENSE_STEP_TITLES.length - 1) },
                                });
                            }
                            setCurrentStep(nextStep);
                        };

                        const handleNext = async () => {
                            const validationErrors = await validateForm();
                            if (Object.keys(validationErrors).length > 0) {
                                const touchedFields = Object.keys(EMPTY_FSSAI_LICENSE_VALUES).reduce<Record<string, boolean>>(
                                    (acc, key) => ({ ...acc, [key]: true }),
                                    {}
                                );
                                setTouched(touchedFields, false);
                                setErrors(validationErrors);
                                return;
                            }

                            await persistAndAdvance(currentStep + 1);
                        };

                        const requiredDocuments = getFssaiLicenseRequiredDocuments(vendorDocuments, values.entityType);
                        const missingMandatoryDocNames = requiredDocuments
                            .filter((doc) => !values.documents[String(doc.document_Nid)]?.docUrl)
                            .map((doc) => doc.doc_name);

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
                                        <FssaiLicenseReviewStep
                                            values={values}
                                            businessName={businessName}
                                            kindOfBusinessRows={kindOfBusinessRows}
                                            selectedFoodProducts={selectedFoodProducts}
                                            requiredDocuments={requiredDocuments}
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
                                                            <FssaiLicenseBusinessInfoStep
                                                                licenseType={licenseType}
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
                                                        <FssaiLicenseDocumentsStep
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

export default FssaiCentralLicenseForm;
