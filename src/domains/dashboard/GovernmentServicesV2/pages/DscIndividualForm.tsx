import { useEffect } from 'react';

import { Flex, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import { paths } from '@src/routes/paths';

import DscIndividualFormBody from '../components/dsc/DscIndividualFormBody';
import StepProgress from '../components/StepProgress';
import useDscApplicationData from '../hooks/useDscApplicationData';
import { buildDscIndividualSchema } from '../schema/dsc';
import { DscIndividualValues } from '../types/dsc';
import { DSC_STEP_TITLES, EMPTY_DSC_INDIVIDUAL_VALUES } from '../utils/dscForm';

const { Title, Text } = Typography;

// Digital Signature - Individual (doc: DSC-Individual.pdf). Paid on IndiaFilings' checkout; then
// applicant (matched by PAN), shipping, identity documents → Review & Submit. No OTP.
const DscIndividualForm = () => {
    const data = useDscApplicationData<DscIndividualValues>('dscIndividualForm', EMPTY_DSC_INDIVIDUAL_VALUES);
    const { selectedService, isFetchingService, hasCheckedDraft, isFiled, currentStep, navigate } = data;

    useEffect(() => {
        if (!isFetchingService && !selectedService) navigate(`${paths.dashboard.governmentServices}/explore`);
    }, [isFetchingService, selectedService, navigate]);

    // A filed application is read-only — show its status page instead (doc §12.4).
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
                    legalBusinessName: data.business?.business_name ?? '',
                },
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isFiled]);

    if (isFetchingService || !selectedService || !hasCheckedDraft || data.isLoadingVariant) {
        return <Skeleton active paragraph={{ rows: 10 }} className="p-4" />;
    }

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">
                <Flex vertical gap={4}>
                    <Title level={4} className="!mb-0">
                        Digital Signature - Individual
                    </Title>
                    <Text style={{ color: '#8C8C8C' }} className="text-sm">
                        Please complete all required fields
                    </Text>
                </Flex>

                <StepProgress steps={DSC_STEP_TITLES} currentStep={currentStep} />

                <Formik<DscIndividualValues>
                    initialValues={data.initialValues}
                    validationSchema={buildDscIndividualSchema(data.identityPath)}
                    onSubmit={() => {}}
                    enableReinitialize
                >
                    <DscIndividualFormBody data={data} />
                </Formik>
            </div>
        </div>
    );
};

export default DscIndividualForm;
