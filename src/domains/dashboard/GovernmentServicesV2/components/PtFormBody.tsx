import { useState } from 'react';

import { Button, Flex, Skeleton, Typography } from 'antd';
import { FormikErrors } from 'formik';
import { NavigateFunction } from 'react-router-dom';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { VendorBusinessDetail, VendorDirector, VendorServiceDocument } from '../apis';
import usePtFormActions from '../hooks/usePtFormActions';
import { PtApplicationValues, Service } from '../types';
import PtDocumentsStep from './pt/PtDocumentsStep';
import PtMainStep from './pt/PtMainStep';
import PtReviewStep from './pt/PtReviewStep';
import RelationshipManagerCard from './RelationshipManagerCard';
import AddVendorDirectorModal from './vendorDirector/AddVendorDirectorModal';
import { directorDisplayName, directorOptionValue } from '../utils/vendorDirector';

const { Text } = Typography;

const FILING_CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';

interface PtFormBodyProps {
    // Formik render-prop bag — hooks that need values (usePtFormActions) must live inside a real
    // component, not the <Formik> render-prop callback itself, same reason as GstFormBody.tsx.
    values: PtApplicationValues;
    setFieldValue: (
        field: string,
        value: unknown,
        shouldValidate?: boolean
    ) => Promise<void | FormikErrors<PtApplicationValues>>;
    validateForm: () => Promise<FormikErrors<PtApplicationValues>>;
    setTouched: (touched: Record<string, boolean>, shouldValidate?: boolean) => void;
    setErrors: (errors: FormikErrors<PtApplicationValues>) => void;
    // From usePtApplicationData, passed straight through.
    userId: number;
    role: string;
    selectedService: Service;
    applicationRowId: number | null;
    engagementId: string | null;
    vendorBusiness: VendorBusinessDetail | null;
    isFetchingBusiness: boolean;
    isChennai: boolean;
    directors: VendorDirector[];
    isSavingDirector: boolean;
    addDirector: (
        director: VendorDirector,
        gid: string,
        applicationId: string | number
    ) => Promise<{ peopleId: string | null } | null>;
    vendorDocuments: VendorServiceDocument[];
    isLoadingVendorDocuments: boolean;
    currentStep: number;
    setCurrentStep: (step: number) => void;
    navigate: NavigateFunction;
    relationshipOptions: { label: string; value: string }[];
}

const PtFormBody = ({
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
    vendorBusiness,
    isFetchingBusiness,
    isChennai,
    directors,
    isSavingDirector,
    addDirector,
    vendorDocuments,
    isLoadingVendorDocuments,
    currentStep,
    setCurrentStep,
    navigate,
    relationshipOptions,
}: PtFormBodyProps) => {
    const dispatch = useAppDispatch();
    const [isAddDirectorModalOpen, setIsAddDirectorModalOpen] = useState(false);

    const entityType = vendorBusiness?.constitution || '';
    const businessName = vendorBusiness?.business_name || vendorBusiness?.trade_name || '';
    // §8 — witness/nominee/shareholder/representative/employee are refused as the Authorized
    // Person; the picker simply never offers them (rather than letting them be picked and erroring).
    const selectableDirectors = directors.filter(
        director =>
            !/^(witness|nominee|shareholder|representative|employee)$/i.test(
                (director.relationship || '').trim()
            )
    );
    const directorOptions = selectableDirectors.map((director, index) => ({
        label: directorDisplayName(director),
        value: directorOptionValue(director, index),
    }));

    const {
        handleNext,
        handleDocumentsNext,
        requiredDocNames,
        isUploadingDocument,
        handleDocumentFileSelect,
        handleDocumentRemove,
        isSubmittingFiling,
        handleSubmitFiling,
    } = usePtFormActions({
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
        vendorApplicationId: vendorBusiness?.application_id ?? null,
        entityType,
        businessName,
        isChennai,
        vendorDocuments,
        currentStep,
        setCurrentStep,
        navigate,
    });

    const selectDirectorById = (directorId: string) => {
        const index = selectableDirectors.findIndex(
            (director, i) => directorOptionValue(director, i) === directorId
        );
        if (index === -1) return;
        const director = selectableDirectors[index];
        setFieldValue('selectedDirectorId', directorId);
        setFieldValue('authorizedPerson', directorDisplayName(director));
        setFieldValue('mobileNumber', director.mobile || '');
        // §8 — "Filled from the person record when that record holds a title; otherwise the field
        // stays on Select" — left untouched when absent, not forced back to blank.
        if (director.salutation) setFieldValue('salutation', director.salutation);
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
        setFieldValue('authorizedPerson', directorDisplayName(director));
        setFieldValue('mobileNumber', director.mobile || '');
        if (director.salutation) setFieldValue('salutation', director.salutation);
        setIsAddDirectorModalOpen(false);
    };

    const isDocumentsStep = currentStep === 1;
    const isReviewStep = currentStep === 2;

    const handlePrimaryAction = () => {
        if (isReviewStep) return handleSubmitFiling();
        if (isDocumentsStep) return handleDocumentsNext();
        return handleNext();
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div
                className={`flex-1 min-w-0 flex flex-col gap-5 ${isReviewStep ? 'max-w-4xl mx-auto w-full' : ''}`}
            >
                <Flex
                    vertical
                    gap={20}
                    className="p-[28px]"
                    style={{
                        border: '1px solid #F0F0F0',
                        backgroundColor: '#FFFFFF',
                        borderRadius: 20,
                        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                    }}
                >
                    {currentStep === 0 &&
                        (isFetchingBusiness ? (
                            <Skeleton active paragraph={{ rows: 6 }} />
                        ) : (
                            <PtMainStep
                                directorOptions={directorOptions}
                                isLoadingDirectors={isFetchingBusiness}
                                onSelectDirector={selectDirectorById}
                                onAddDirector={() => setIsAddDirectorModalOpen(true)}
                                isChennai={isChennai}
                            />
                        ))}
                    {isDocumentsStep && (
                        <PtDocumentsStep
                            documents={values.documents}
                            vendorDocuments={vendorDocuments}
                            isLoadingDocuments={isLoadingVendorDocuments}
                            isUploadingDocument={isUploadingDocument}
                            requiredDocNames={requiredDocNames}
                            onFileSelect={handleDocumentFileSelect}
                            onRemove={handleDocumentRemove}
                        />
                    )}
                    {isReviewStep && (
                        <PtReviewStep
                            values={values}
                            businessName={businessName}
                            entityType={entityType}
                            directors={directors}
                            vendorDocuments={vendorDocuments}
                            isChennai={isChennai}
                            onEdit={setCurrentStep}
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

                {isReviewStep && (
                    <CheckboxInput name="filingConfirmed" isRequired>
                        <Text className="!text-[14px] !text-[#1e293b]">{FILING_CONFIRM_TEXT}</Text>
                    </CheckboxInput>
                )}

                <Flex justify={currentStep > 0 ? 'space-between' : 'end'} gap={12}>
                    {currentStep > 0 && (
                        <Button onClick={() => setCurrentStep(currentStep - 1)}>Back</Button>
                    )}
                    <Button
                        type="primary"
                        danger
                        size="large"
                        className="!min-w-[140px]"
                        onClick={handlePrimaryAction}
                        loading={isReviewStep && isSubmittingFiling}
                    >
                        {isReviewStep ? 'Submit' : 'Continue'}
                    </Button>
                </Flex>
            </div>

            {!isReviewStep && (
                <aside className="w-full lg:w-[400px] shrink-0">
                    <RelationshipManagerCard engagementId={engagementId} />
                </aside>
            )}
        </div>
    );
};

export default PtFormBody;
