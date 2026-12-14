import { useEffect } from 'react';

import { Flex, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import { paths } from '@src/routes/paths';

import StartupIndiaFormBody from '../components/startupIndia/StartupIndiaFormBody';
import StepProgress from '../components/StepProgress';
import useStartupIndiaApplicationData from '../hooks/useStartupIndiaApplicationData';
import { startupIndiaForm1Schema, startupIndiaFullSchema } from '../schema/startupIndia';
import { StartupIndiaFormValues } from '../types/startupIndia';
import { STARTUP_INDIA_STEP_TITLES } from '../utils/startupIndiaForm';

const { Title, Text } = Typography;

// Startup India (doc: Startup-India.pdf). Form 1 facts → Form 2 narratives + documents → Review &
// Submit → direct SmartForm submit, same flow as IEC. Form 1's Continue drafts Form 2 via our Gemini call.
const StartupIndiaForm = () => {
    const data = useStartupIndiaApplicationData();
    const { selectedService, isFetchingService, hasCheckedDraft, isFiled, currentStep, navigate } = data;

    useEffect(() => {
        if (!isFetchingService && !selectedService) navigate(`${paths.dashboard.governmentServices}/explore`);
    }, [isFetchingService, selectedService, navigate]);

    // A filed application is locked — show its status page instead of the form.
    useEffect(() => {
        if (!isFiled) return;
        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            replace: true,
            state: {
                application: {
                    id: data.applicationRowId,
                    applicationId: null,
                    engagementId: data.engagementId,
                    status: 'COMPLETED',
                    paymentStatus: 'COMPLETED',
                    createdOn: null,
                    serviceName: selectedService?.name,
                    legalBusinessName: data.businessName,
                },
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isFiled]);

    if (isFetchingService || !selectedService || !hasCheckedDraft) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        Startup India
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Please complete all required fields
                    </Text>
                </Flex>

                <StepProgress steps={STARTUP_INDIA_STEP_TITLES} currentStep={currentStep} />

                <Formik<StartupIndiaFormValues>
                    initialValues={data.initialValues}
                    validationSchema={currentStep === 0 ? startupIndiaForm1Schema : startupIndiaFullSchema}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    <StartupIndiaFormBody data={data} />
                </Formik>
            </div>
        </div>
    );
};

export default StartupIndiaForm;
