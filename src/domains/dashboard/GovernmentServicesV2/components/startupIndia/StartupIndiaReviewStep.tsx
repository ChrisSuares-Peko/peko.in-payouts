import { Button, Checkbox, Flex, Typography } from 'antd';
import dayjs from 'dayjs';

import StartupIndiaPreview from './StartupIndiaPreview';
import { VendorServiceDocument } from '../../apis';
import { UploadedStartupIndiaDocument } from '../../hooks/useStartupIndiaApplicationData';
import { KycPerson } from '../../hooks/useStartupIndiaPeopleDocuments';
import { StartupIndiaFormValues } from '../../types/startupIndia';
import { verificationText } from '../../utils/startupIndiaForm';

const { Text } = Typography;

interface StartupIndiaReviewStepProps {
    values: StartupIndiaFormValues;
    businessName: string;
    vendorDocuments: VendorServiceDocument[];
    uploadedDocuments: Record<string, UploadedStartupIndiaDocument>;
    peopleDocuments: KycPerson[];
    isLoadingDocuments: boolean;
    isConfirmed: boolean;
    isSubmitting: boolean;
    onConfirmChange: (checked: boolean) => void;
    onEdit: (step: number) => void;
    onBack: () => void;
    onSubmit: () => void;
}

const CARD_STYLE = { border: '1px solid #F0F0F0', backgroundColor: '#FFFFFF', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' };

// Same shape as IecReviewStep; the checkbox carries the doc §9 verification declaration.
const StartupIndiaReviewStep = ({
    values,
    businessName,
    vendorDocuments,
    uploadedDocuments,
    peopleDocuments,
    isLoadingDocuments,
    isConfirmed,
    isSubmitting,
    onConfirmChange,
    onEdit,
    onBack,
    onSubmit,
}: StartupIndiaReviewStepProps) => (
    <div className="flex flex-col gap-5 w-full">
        <Flex vertical gap={20} className="py-6 px-6 sm:px-10" style={CARD_STYLE}>
            <StartupIndiaPreview
                values={values}
                businessName={businessName}
                vendorDocuments={vendorDocuments}
                uploadedDocuments={uploadedDocuments}
                peopleDocuments={peopleDocuments}
                onEdit={onEdit}
            />
        </Flex>

        <Flex vertical gap={8}>
            <Checkbox checked={isConfirmed} disabled={isSubmitting} onChange={(e) => onConfirmChange(e.target.checked)}>
                {verificationText(values.authorizedPerson)}
            </Checkbox>
            <Text className="!text-[13px] !text-[#94a3b8] pl-6">Date: {dayjs().format('DD-MM-YYYY')}</Text>
        </Flex>

        <Flex justify="space-between" gap={12}>
            <Button danger size="large" className="!min-w-[140px]" disabled={isSubmitting} onClick={onBack}>
                Back
            </Button>
            <Button
                type="primary"
                danger
                size="large"
                className="!min-w-[180px]"
                disabled={!isConfirmed || isLoadingDocuments}
                loading={isSubmitting}
                onClick={onSubmit}
            >
                Submit Application
            </Button>
        </Flex>
    </div>
);

export default StartupIndiaReviewStep;
