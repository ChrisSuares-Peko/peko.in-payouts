import { Flex, Skeleton, Typography } from 'antd';
import dayjs from 'dayjs';
import { Formik } from 'formik';

import { paths } from '@src/routes/paths';

import StepProgress from '../components/StepProgress';
import UdyamFormBody from '../components/udyam/UdyamFormBody';
import useUdyamApplicationData from '../hooks/useUdyamApplicationData';
import { UdyamValues } from '../types';
import { UDYAM_STEP_TITLES, buildUdyamStepSchemas } from '../utils/udyamForm';

const { Title, Text } = Typography;

// UDYAM Registration (doc Figures 1-3) — Enterprise Details, Address Details, Activity &
// Employees, then a read-only Preview that confirms and files. Page data lives in
// useUdyamApplicationData; the fields, Continue and Submit live in UdyamFormBody.
const UdyamRegistrationForm = () => {
    const {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        engagementId,
        vendorApplicationId,
        hasCheckedDraft,
        isLocked,
        currentStep,
        setCurrentStep,
        directorKit,
        hasVendorBank,
        initialValues,
    } = useUdyamApplicationData();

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

    // Same post-filing landing as Trademark: the Tracking page, handed the just-filed application.
    const handleFiled = (rowId: number, companyName: string) =>
        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            state: {
                application: {
                    id: rowId,
                    applicationId: vendorApplicationId,
                    engagementId,
                    status: 'COMPLETED',
                    paymentStatus: 'COMPLETED',
                    createdOn: new Date().toISOString(),
                    serviceName: selectedService.name,
                    legalBusinessName: companyName,
                },
            },
        });

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        UDYAM Registration - Application
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        {isLocked
                            ? 'Overview the Application Information'
                            : `Step ${currentStep + 1} of ${UDYAM_STEP_TITLES.length}: ${UDYAM_STEP_TITLES[currentStep]}`}
                    </Text>
                </Flex>

                <StepProgress steps={UDYAM_STEP_TITLES} currentStep={currentStep} />

                <Formik<UdyamValues>
                    initialValues={initialValues}
                    validationSchema={buildUdyamStepSchemas(!hasVendorBank)[currentStep]}
                    enableReinitialize
                    onSubmit={() => {}}
                >
                    {({ values, validateForm, setTouched, setErrors, setFieldValue }) => (
                        <UdyamFormBody
                            values={values}
                            setFieldValue={setFieldValue}
                            validateForm={validateForm}
                            setTouched={setTouched}
                            setErrors={setErrors}
                            userId={userId}
                            role={role}
                            vendorCatalogId={selectedService.accessKey}
                            applicationRowId={applicationRowId}
                            currentStep={currentStep}
                            setCurrentStep={setCurrentStep}
                            engagementId={engagementId}
                            applicationDate={dayjs().format('DD-MM-YYYY')}
                            directorKit={directorKit}
                            askForBank={!hasVendorBank}
                            isLocked={isLocked}
                            onFiled={handleFiled}
                        />
                    )}
                </Formik>
            </div>
        </div>
    );
};

export default UdyamRegistrationForm;
