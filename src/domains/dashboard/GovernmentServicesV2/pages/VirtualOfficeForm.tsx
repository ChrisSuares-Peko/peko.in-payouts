import { useEffect } from 'react';

import { Flex, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import { paths } from '@src/routes/paths';

import StepProgress from '../components/StepProgress';
import VirtualOfficeFormBody from '../components/virtualOffice/VirtualOfficeFormBody';
import useVirtualOfficeApplicationData from '../hooks/useVirtualOfficeApplicationData';
import { virtualOfficeSchema } from '../schema/virtualOffice';
import { VirtualOfficeFormValues } from '../types/virtualOffice';
import { VIRTUAL_OFFICE_STEP_TITLES } from '../utils/virtualOfficeForm';

const { Title, Text } = Typography;

// Virtual Office - India (doc: Virtual-Office.pdf). Paid on IndiaFilings' checkout, then people +
// state + documents → Review & Submit → direct SmartForm submit, same flow as Startup India.
// The rental-workspace package fields (doc §10) are not built yet — pending IndiaFilings.
const VirtualOfficeForm = () => {
    const data = useVirtualOfficeApplicationData();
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

    if (isFetchingService || !selectedService || !hasCheckedDraft || data.isLoadingPlan) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        Virtual Office - India
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Please complete all required fields
                    </Text>
                </Flex>

                <StepProgress steps={VIRTUAL_OFFICE_STEP_TITLES} currentStep={currentStep} />

                <Formik<VirtualOfficeFormValues>
                    initialValues={data.initialValues}
                    validationSchema={virtualOfficeSchema}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    <VirtualOfficeFormBody data={data} />
                </Formik>
            </div>
        </div>
    );
};

export default VirtualOfficeForm;
