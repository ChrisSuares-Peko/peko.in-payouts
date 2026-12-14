import { Flex, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import { paths } from '@src/routes/paths';

import PtFormBody from '../components/PtFormBody';
import StepProgress from '../components/StepProgress';
import usePtApplicationData from '../hooks/usePtApplicationData';
import { ptMainStepSchema, ptReviewSchema } from '../schema';
import { PtApplicationValues } from '../types';
import { PT_STEP_TITLES, ptRelationshipOptionsForEntityType } from '../utils/ptForm';

const { Title, Text } = Typography;

// Professional Tax Registration (Professional-Tax-Registration.pdf) — one business, one
// authorized person, a single Main path with a Documents step (§3's "complete user journey"). Page
// data (business/directors/draft resolution) lives in usePtApplicationData; the Formik-bound step
// handlers live in usePtFormActions, called from PtFormBody — same split GstRegistrationForm.tsx
// uses.
const PtRegistrationForm = () => {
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
        isChennai,
        directors,
        isSavingDirector,
        addDirector,
        vendorDocuments,
        isLoadingVendorDocuments,
    } = usePtApplicationData();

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

    const getValidationSchema = () => {
        if (currentStep === 0) return ptMainStepSchema(isChennai);
        if (currentStep === 2) return ptReviewSchema;
        return undefined;
    };
    const relationshipOptions = ptRelationshipOptionsForEntityType(
        vendorBusiness?.constitution || ''
    );

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        {selectedService.name} - Application
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Step {currentStep + 1} of {PT_STEP_TITLES.length}: {PT_STEP_TITLES[currentStep]}
                    </Text>
                </Flex>

                <StepProgress steps={PT_STEP_TITLES} currentStep={currentStep} />

                <Formik<PtApplicationValues>
                    initialValues={initialValues}
                    validationSchema={getValidationSchema()}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    {({ values, setFieldValue, validateForm, setTouched, setErrors }) => (
                        <PtFormBody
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
                            vendorBusiness={vendorBusiness}
                            isFetchingBusiness={isFetchingBusiness}
                            isChennai={isChennai}
                            directors={directors}
                            isSavingDirector={isSavingDirector}
                            addDirector={addDirector}
                            vendorDocuments={vendorDocuments}
                            isLoadingVendorDocuments={isLoadingVendorDocuments}
                            currentStep={currentStep}
                            setCurrentStep={setCurrentStep}
                            navigate={navigate}
                            relationshipOptions={relationshipOptions}
                        />
                    )}
                </Formik>
            </div>
        </div>
    );
};

export default PtRegistrationForm;
