import { Button, Checkbox, Flex, Typography } from 'antd';
import dayjs from 'dayjs';

import VirtualOfficePreview from './VirtualOfficePreview';
import { VendorDirector, VendorServiceDocument } from '../../apis';
import { KycPerson, UploadedServiceDocument } from '../../types/peopleKyc';
import { VirtualOfficeFormValues } from '../../types/virtualOffice';
import { verificationText } from '../../utils/virtualOfficeForm';

const { Text } = Typography;

interface VirtualOfficeReviewStepProps {
    values: VirtualOfficeFormValues;
    businessName: string;
    directors: VendorDirector[];
    vendorDocuments: VendorServiceDocument[];
    uploadedDocuments: Record<string, UploadedServiceDocument>;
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

// Summary, declaration checkbox (doc §8 verification paragraph) and Submit.
const VirtualOfficeReviewStep = ({
    values,
    businessName,
    directors,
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
}: VirtualOfficeReviewStepProps) => (
    <div className="flex flex-col gap-5 w-full">
        <Flex vertical gap={20} className="py-6 px-6 sm:px-10" style={CARD_STYLE}>
            <VirtualOfficePreview
                values={values}
                businessName={businessName}
                directors={directors}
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

export default VirtualOfficeReviewStep;
