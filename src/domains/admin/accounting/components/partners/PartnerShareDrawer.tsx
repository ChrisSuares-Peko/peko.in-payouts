import { Flex, Form, Typography } from 'antd';
import * as Yup from 'yup';

import FileUploadInput from '@components/atomic/inputs/FileUploadInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import useGeneralApi from '@src/domains/admin/users/hooks/useGeneralApi';

import { PartnerInvoiceInputs } from '../../utils/partnerInvoice';

export type PartnerShareFormValues = {
    sharePercentage: string;
    gatewayChargePercentage: string;
    gatewayChargeFixed: string;
    state: string;
} & PartnerInvoiceInputs;

type PartnerShareDrawerProps = {
    open: boolean;
    title: string;
    initialValues: PartnerShareFormValues;
    isLoading?: boolean;
    onCancel: () => void;
    onSubmit: (values: PartnerShareFormValues) => void;
};

const blankAsUnset = (value: unknown, original: unknown) =>
    original === '' || original === null || original === undefined ? undefined : value;

const GSTIN_PATTERN = /^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$/;
const SITE_PATTERN = /^((https?:\/\/)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:[0-9]+)?(\/\S*)?)?$/i;

export const partnerShareSchema = Yup.object({
    sharePercentage: Yup.number()
        .typeError('Enter a valid percentage')
        .min(0, 'Cannot be negative')
        .max(100, 'Cannot exceed 100')
        .required('Share percentage is required'),
    gatewayChargePercentage: Yup.number()
        .transform(blankAsUnset)
        .typeError('Enter a valid percentage')
        .min(0, 'Cannot be negative')
        .max(100, 'Cannot exceed 100'),
    gatewayChargeFixed: Yup.number()
        .transform(blankAsUnset)
        .typeError('Enter a valid amount')
        .min(0, 'Cannot be negative'),
    legalName: Yup.string().trim().max(150, 'Cannot exceed 150 characters'),
    email: Yup.string().trim().email('Enter a valid email').max(150, 'Cannot exceed 150 characters'),
    phone: Yup.string()
        .trim()
        .matches(/^(\+?[0-9]{8,15})?$/, 'Enter 8 to 15 digits'),
    addressLine1: Yup.string().trim().max(150, 'Cannot exceed 150 characters'),
    addressLine2: Yup.string().trim().max(150, 'Cannot exceed 150 characters'),
    city: Yup.string().trim().max(60, 'Cannot exceed 60 characters'),
    pincode: Yup.string()
        .trim()
        .matches(/^([0-9]{6})?$/, 'Pincode must be 6 digits'),
    siteUrl: Yup.string()
        .trim()
        .matches(SITE_PATTERN, 'Enter a valid URL')
        .max(200, 'Cannot exceed 200 characters'),
    gstin: Yup.string()
        .trim()
        .transform(value => (typeof value === 'string' ? value.toUpperCase() : value))
        .matches(GSTIN_PATTERN, 'Enter a valid 15-character GSTIN'),
});

const PartnerShareDrawer = ({
    open,
    title,
    initialValues,
    isLoading,
    onCancel,
    onSubmit,
}: PartnerShareDrawerProps) => {
    const { stateData } = useGeneralApi();

    return (
        <CustomModalWithForm
            open={open}
            modalTitle={title}
            initialValues={initialValues}
            validationSchema={partnerShareSchema}
            handleCancel={onCancel}
            handleFormSubmit={values => onSubmit(values as PartnerShareFormValues)}
            isLoading={isLoading}
            firstBtnTxt="Save"
            reinitialise
        >
            <Form layout="vertical">
                <TextInput
                    name="sharePercentage"
                    label="Partner share (%)"
                    placeholder="e.g. 15"
                    type="text"
                    allowDecimalsOnly
                    isRequired
                />
                <TextInput
                    name="gatewayChargePercentage"
                    label="Gateway charge (%)"
                    placeholder="e.g. 1.95"
                    type="text"
                    allowDecimalsOnly
                />
                <TextInput
                    name="gatewayChargeFixed"
                    label="Gateway charge per transaction (₹)"
                    placeholder="e.g. 3"
                    type="text"
                    allowDecimalsOnly
                />
                <Flex vertical gap={4} className="mt-6 mb-4">
                    <Typography.Text className="font-medium text-textHeadings">
                        Invoice and receipt details
                    </Typography.Text>
                    <Typography.Text className="text-[13px] text-textBody">
                        Shown on this partner’s invoices and receipts. Without a legal name the
                        brand name is used, and without an address none is shown. Other blank
                        fields use Peko’s. State is the partner’s own state, the same one on their
                        user profile.
                    </Typography.Text>
                </Flex>
                <TextInput
                    name="legalName"
                    label="Legal name"
                    placeholder="e.g. PEKO PLATFORMS PRIVATE LIMITED"
                    type="text"
                    maxLength={150}
                />
                <TextInput
                    name="email"
                    label="Email"
                    placeholder="e.g. reach@peko.one"
                    type="text"
                    maxLength={150}
                />
                <TextInput
                    name="phone"
                    label="Phone number"
                    placeholder="e.g. 02248930373"
                    type="text"
                    maxLength={16}
                    inputMode="tel"
                />
                <TextInput
                    name="addressLine1"
                    label="Address line 1"
                    placeholder="e.g. 2nd Floor, 55, Lane-2"
                    type="text"
                    maxLength={150}
                />
                <TextInput
                    name="addressLine2"
                    label="Address line 2"
                    placeholder="e.g. Westend Marg"
                    type="text"
                    maxLength={150}
                />
                <TextInput
                    name="city"
                    label="City"
                    placeholder="e.g. New Delhi"
                    type="text"
                    maxLength={60}
                />
                <SelectInput
                    name="state"
                    label="State"
                    placeholder="Select state"
                    options={stateData ?? []}
                    showSearch
                    optionFilterProp="label"
                />
                <TextInput
                    name="pincode"
                    label="Pincode"
                    placeholder="e.g. 110030"
                    type="text"
                    maxLength={6}
                    allowNumbersOnly
                />
                <TextInput name="country" label="Country" type="text" values="India" isDisabled />
                <TextInput
                    name="siteUrl"
                    label="Site URL"
                    placeholder="e.g. www.peko.one"
                    type="text"
                    maxLength={200}
                />
                <TextInput
                    name="gstin"
                    label="GSTIN"
                    placeholder="e.g. 07AAOCP9213H1Z4"
                    type="text"
                    maxLength={15}
                    convertToUppercase
                />
                <FileUploadInput
                    name="logo"
                    label="Logo"
                    format="logoFormat"
                    showFileName
                    allowFileDelete
                    allowedFileTypes={['image/jpeg', 'image/png']}
                    maxFileSize={2048}
                />
            </Form>
        </CustomModalWithForm>
    );
};

export default PartnerShareDrawer;
