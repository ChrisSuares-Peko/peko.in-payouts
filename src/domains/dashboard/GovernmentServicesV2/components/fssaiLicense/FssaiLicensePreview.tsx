import { Button, Flex, Typography } from 'antd';

import { VendorServiceDocument } from '../../apis';
import { FssaiFoodProduct, FssaiKindOfBusinessRow } from '../../apis/fssai';
import { FssaiLicenseApplicantDetailsValues, FssaiUploadedDocument } from '../../types';

const { Text } = Typography;

interface FssaiLicensePreviewProps {
    values: FssaiLicenseApplicantDetailsValues;
    businessName: string;
    kindOfBusinessRows: FssaiKindOfBusinessRow[];
    selectedFoodProducts: FssaiFoodProduct[];
    requiredDocuments: VendorServiceDocument[];
    onEdit: (step: number) => void;
}

const PreviewRow = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <Text className="!text-[14px] !text-[#1e293b] break-words">{value || '—'}</Text>
    </Flex>
);

const SectionHeader = ({ title, onEdit }: { title: string; onEdit: () => void }) => (
    <Flex justify="space-between" align="center">
        <Text strong className="!text-[16px] !text-[#1e293b]">
            {title}
        </Text>
        <Button type="link" onClick={onEdit} className="!p-0 !h-auto !text-[#ff4f4f]">
            Edit
        </Button>
    </Flex>
);

const FssaiLicensePreview = ({
    values,
    businessName,
    kindOfBusinessRows,
    selectedFoodProducts,
    requiredDocuments,
    onEdit,
}: FssaiLicensePreviewProps) => {
    const kindOfBusinessLabels = values.kindOfBusinessIds
        .map((id) => kindOfBusinessRows.find((row) => row.id === id)?.category)
        .filter((label): label is string => Boolean(label));
    const foodProductLabels = selectedFoodProducts.map((product) => product.name);
    const isTatkal = values.filingMethod === 'Tatkal';
    const authorizedPersonLabel = values.authorizedPerson
        ? [values.salutation, values.authorizedPerson].filter(Boolean).join(' ')
        : '';

    return (
        <Flex vertical gap={20}>
            <Flex vertical gap={12}>
                <SectionHeader title="Business Info" onEdit={() => onEdit(0)} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <PreviewRow label="Business Name" value={businessName} />
                    <PreviewRow label="Entity Type" value={values.entityType} />
                    <PreviewRow label="Authorized Person" value={authorizedPersonLabel} />
                    <PreviewRow label="License Type" value={values.licenseType} />
                    <PreviewRow label="Filing Method" value={values.filingMethod} />
                    <PreviewRow label="No of Years" value={isTatkal ? '1' : values.numberOfYears} />
                    {isTatkal && <PreviewRow label="GSTIN" value={values.gstin} />}
                    {isTatkal && <PreviewRow label="CIN/LLPIN" value={values.cinLlpin} />}
                    <PreviewRow label="Fssai Search (Kind of Business)" value={kindOfBusinessLabels.join(', ')} />
                    <PreviewRow label="Product Search" value={foodProductLabels.join(', ')} />
                </div>
            </Flex>

            <Flex vertical gap={12}>
                <SectionHeader title="Address Info" onEdit={() => onEdit(1)} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <PreviewRow label="Address" value={values.address} />
                    <PreviewRow label="State" value={values.state} />
                    <PreviewRow label="Pincode" value={values.pincode} />
                    <PreviewRow label="District" value={values.district} />
                    <PreviewRow label="Sub Division" value={values.subDivision} />
                    <PreviewRow label="Village" value={values.village} />
                </div>
            </Flex>

            {requiredDocuments.length > 0 && (
                <Flex vertical gap={12}>
                    <SectionHeader title="Documents" onEdit={() => onEdit(2)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {requiredDocuments.map((doc) => {
                            const uploaded: FssaiUploadedDocument | null | undefined = values.documents[String(doc.document_Nid)];
                            return <PreviewRow key={doc.document_Nid} label={doc.doc_name} value={uploaded?.fileName} />;
                        })}
                    </div>
                </Flex>
            )}
        </Flex>
    );
};

export default FssaiLicensePreview;
