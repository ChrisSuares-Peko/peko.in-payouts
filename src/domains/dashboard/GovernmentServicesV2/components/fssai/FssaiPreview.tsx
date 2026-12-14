import { Button, Flex, Typography } from 'antd';

import { FssaiFoodProduct, FssaiKindOfBusinessRow } from '../../apis/fssai';
import { FssaiApplicantDetailsValues } from '../../types';

const { Text } = Typography;

interface FssaiPreviewProps {
    values: FssaiApplicantDetailsValues;
    businessName: string;
    kindOfBusinessRows: FssaiKindOfBusinessRow[];
    selectedFoodProducts: FssaiFoodProduct[];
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

// Read-only summary for the Preview step — the live side panel elsewhere on this form is just the
// RelationshipManagerCard, so this is the only place all entered values are shown together before
// filing.
const FssaiPreview = ({ values, businessName, kindOfBusinessRows, selectedFoodProducts, onEdit }: FssaiPreviewProps) => {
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
                    <PreviewRow label="Filing Method" value={values.filingMethod} />
                    <PreviewRow label="No of Years" value={isTatkal ? '1' : values.numberOfYears} />
                    {isTatkal && <PreviewRow label="PAN Number" value={values.pan} />}
                    <PreviewRow
                        label="FSSAI License or Business Search"
                        value={kindOfBusinessLabels.join(', ')}
                    />
                    <PreviewRow label="Food Products" value={foodProductLabels.join(', ')} />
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
        </Flex>
    );
};

export default FssaiPreview;
