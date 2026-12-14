import { useState } from 'react';

import { Flex } from 'antd';
import { FormikErrors, FormikTouched } from 'formik';

import UdyamFormFooter from './UdyamFormFooter';
import UdyamFormOneFields from './UdyamFormOneFields';
import UdyamFormThreeFields from './UdyamFormThreeFields';
import UdyamFormTwoFields from './UdyamFormTwoFields';
import UdyamPreviewPanel from './UdyamPreviewPanel';
import useUdyamAddress from '../../hooks/useUdyamAddress';
import { UdyamDirectorKit } from '../../hooks/useUdyamApplicationData';
import useUdyamFormActions from '../../hooks/useUdyamFormActions';
import { UdyamValues } from '../../types';
import { UDYAM_STEP_TITLES } from '../../utils/udyamForm';
import RelationshipManagerCard from '../RelationshipManagerCard';

interface UdyamFormBodyProps {
    values: UdyamValues;
    setFieldValue: (field: string, value: unknown) => void;
    validateForm: () => Promise<FormikErrors<UdyamValues>>;
    setTouched: (touched: FormikTouched<UdyamValues>, shouldValidate?: boolean) => void;
    setErrors: (errors: FormikErrors<UdyamValues>) => void;
    userId: number;
    role: string;
    vendorCatalogId: string;
    applicationRowId: number | null;
    currentStep: number;
    setCurrentStep: (step: number) => void;
    engagementId: string | null; // RM card's live lookup; null until Create Order has run
    applicationDate: string;
    directorKit: UdyamDirectorKit;
    askForBank: boolean;
    isLocked: boolean;
    onFiled: (applicationRowId: number, companyName: string) => void;
}

// Step fields left, Relationship Manager right; inside <Formik> like TrademarkFormBody.
const UdyamFormBody = ({
    values,
    setFieldValue,
    validateForm,
    setTouched,
    setErrors,
    userId,
    role,
    vendorCatalogId,
    applicationRowId,
    currentStep,
    setCurrentStep,
    engagementId,
    applicationDate,
    directorKit,
    askForBank,
    isLocked,
    onFiled,
}: UdyamFormBodyProps) => {
    // Gates Submit on the Preview step; cleared whenever the user steps back to edit.
    const [isConfirmed, setIsConfirmed] = useState(false);
    const { stateOptions, businessDistricts, unitDistricts, handleStateChange, handlePincodeChange, lookingUpPin } =
        useUdyamAddress({ values, setFieldValue, userId, role });
    const { isSaving, handleNameChange, handlePersonChange, applyDirector, handleContinue, handleSubmitFiling } =
        useUdyamFormActions({
        values,
        setFieldValue,
        validateForm,
        setTouched,
        setErrors,
        userId,
        role,
        accessKey: vendorCatalogId,
        applicationRowId,
        currentStep,
        setCurrentStep,
        directors: directorKit.directors,
        askForBank,
        onFiled,
    });

    let stepFields;
    if (currentStep === 0) {
        stepFields = (
            <UdyamFormOneFields
                onNameChange={handleNameChange}
                directorKit={directorKit}
                userId={userId}
                role={role}
                onPersonChange={handlePersonChange}
                onDirectorAdded={applyDirector}
                askForBank={askForBank}
                isDisabled={isLocked}
            />
        );
    } else if (currentStep === 1) {
        stepFields = (
            <UdyamFormTwoFields
                statesList={stateOptions}
                businessDistrictOptions={businessDistricts}
                unitDistrictOptions={unitDistricts}
                onBusinessStateChange={handleStateChange('businessAddress')}
                onUnitStateChange={handleStateChange('unitAddress')}
                onBusinessPincodeChange={handlePincodeChange('businessAddress')}
                onUnitPincodeChange={handlePincodeChange('unitAddress')}
                lookingUpPin={lookingUpPin}
                plantSameAsBusinessAddress={values.plantSameAsBusinessAddress}
                isDisabled={isLocked}
            />
        );
    } else if (currentStep === 2) {
        stepFields = (
            <UdyamFormThreeFields
                userId={userId}
                role={role}
                isDisabled={isLocked}
            />
        );
    } else {
        // Preview — read-only, gated by the confirmation checkbox before it can be filed.
        stepFields = (
            <UdyamPreviewPanel
                values={values}
                authorisedPersonName={values.authorisedPerson}
                applicationDate={applicationDate}
            />
        );
    }

    const isPreviewStep = currentStep === UDYAM_STEP_TITLES.length - 1;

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
                    {stepFields}
                </Flex>

                {!isLocked && (
                    <UdyamFormFooter
                        isPreviewStep={isPreviewStep}
                        isConfirmed={isConfirmed}
                        onConfirmChange={setIsConfirmed}
                        isFirstStep={currentStep === 0}
                        isSaving={isSaving}
                        onBack={() => {
                            setIsConfirmed(false);
                            setCurrentStep(currentStep - 1);
                        }}
                        onContinue={handleContinue}
                        onSubmit={handleSubmitFiling}
                    />
                )}
            </div>

            <aside className="w-full lg:w-[400px] shrink-0 flex flex-col gap-6">
                <RelationshipManagerCard engagementId={engagementId} />
            </aside>
        </div>
    );
};

export default UdyamFormBody;
