import { Flex, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import StepProgress from '../components/StepProgress';
import TanFormBody from '../components/tan/TanFormBody';
import useTanApplicationData from '../hooks/useTanApplicationData';
import { TanFormValues } from '../types';
import { STEP_TITLES, STEP_VALIDATION_SCHEMAS } from '../utils/tanForm';

const { Title, Text } = Typography;

const TanRegistrationForm = () => {
    const {
        userId,
        role,
        selectedService,
        isFetchingService,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        applicationRowId,
        engagementId,
        vendorGid,
        vendorApplicationId,
        initialValues,
        businessContext,
        apiPeople,
        isLoadingPeople,
        vendorDocuments,
        isLoadingVendorDocuments,
        goBack,
        navigate,
    } = useTanApplicationData();

    if (isFetchingService || !hasCheckedDraft) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    if (!selectedService) return null;

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name} - Application
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Step {currentStep + 1} of {STEP_TITLES.length}: {STEP_TITLES[currentStep]}
                    </Text>
                </Flex>

                <StepProgress steps={STEP_TITLES} currentStep={currentStep} />

                <Formik<TanFormValues>
                    initialValues={initialValues}
                    validationSchema={STEP_VALIDATION_SCHEMAS[currentStep]}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    {({ values, validateForm, setTouched, setErrors, setFieldValue }) => (
                        <TanFormBody
                            values={values}
                            setFieldValue={setFieldValue}
                            validateForm={validateForm}
                            setTouched={setTouched}
                            setErrors={setErrors}
                            userId={userId}
                            role={role}
                            selectedService={selectedService}
                            applicationRowId={applicationRowId}
                            engagementId={engagementId}
                            vendorGid={vendorGid}
                            vendorApplicationId={vendorApplicationId}
                            businessContext={businessContext}
                            apiPeople={apiPeople}
                            isLoadingPeople={isLoadingPeople}
                            vendorDocuments={vendorDocuments}
                            isLoadingVendorDocuments={isLoadingVendorDocuments}
                            currentStep={currentStep}
                            setCurrentStep={setCurrentStep}
                            navigate={navigate}
                            goBack={goBack}
                        />
                    )}
                </Formik>
            </div>
        </div>
    );
};

export default TanRegistrationForm;
