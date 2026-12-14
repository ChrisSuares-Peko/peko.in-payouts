import { useEffect } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Col, Flex, Form, Row, Tag, Typography } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { VendorBusiness } from '../../apis';
import { FssaiFoodProduct, FssaiKindOfBusinessRow } from '../../apis/fssai';
import { FssaiLicenseApplicantDetailsValues } from '../../types';
import { FILING_METHOD_OPTIONS, NUMBER_OF_YEARS_OPTIONS, SALUTATION_OPTIONS } from '../../utils/fssaiForm';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

const { Text } = Typography;

const authorizedPersonPlaceholder = (businessApplicationId: string, isLoadingDirectors: boolean): string => {
    if (!businessApplicationId) return 'Loading business…';
    if (isLoadingDirectors) return 'Loading directors…';
    return 'Select the authorized person';
};

interface FssaiLicenseBusinessInfoStepProps {
    licenseType: 'State' | 'Central';
    businesses: VendorBusiness[];
    isLoadingBusinesses: boolean;
    onSelectBusiness: (business: VendorBusiness | undefined) => void;
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectDirector: (directorId: string) => void;
    onAddDirector: () => void;
    selectedKindOfBusinessIds: string[];
    kindOfBusinessRows: FssaiKindOfBusinessRow[];
    onOpenKindOfBusiness: () => void;
    selectedFoodProducts: FssaiFoodProduct[];
    onOpenFoodProducts: () => void;
    onRemoveFoodProduct: (productId: string) => void;
    filingMethod: string;
}

const FssaiLicenseBusinessInfoStep = ({
    licenseType,
    businesses,
    isLoadingBusinesses,
    onSelectBusiness,
    directorOptions,
    isLoadingDirectors,
    onSelectDirector,
    onAddDirector,
    selectedKindOfBusinessIds,
    kindOfBusinessRows,
    onOpenKindOfBusiness,
    selectedFoodProducts,
    onOpenFoodProducts,
    onRemoveFoodProduct,
    filingMethod,
}: FssaiLicenseBusinessInfoStepProps) => {
    const { values, touched, errors, setFieldValue } = useFormikContext<FssaiLicenseApplicantDetailsValues>();
    const isTatkal = filingMethod === 'Tatkal';

    useEffect(() => {
        if (isTatkal && values.numberOfYears !== '1') setFieldValue('numberOfYears', '1');
    }, [isTatkal, values.numberOfYears, setFieldValue]);

    useEffect(() => {
        if (isLoadingBusinesses || values.businessApplicationId) return;
        const firstCreated = businesses.reduce<VendorBusiness | null>(
            (earliest, b) => (!earliest || b.application_id < earliest.application_id ? b : earliest),
            null
        );
        if (firstCreated) onSelectBusiness(firstCreated);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoadingBusinesses, businesses, values.businessApplicationId]);

    const kindOfBusinessError = touched.kindOfBusinessIds && typeof errors.kindOfBusinessIds === 'string'
        ? errors.kindOfBusinessIds
        : undefined;
    const foodProductError = touched.foodProductIds && typeof errors.foodProductIds === 'string'
        ? errors.foodProductIds
        : undefined;
    const kindOfBusinessTags = selectedKindOfBusinessIds
        .map((id) => {
            const label = kindOfBusinessRows.find((row) => row.id === id)?.category;
            return label ? { id, label } : null;
        })
        .filter((tag): tag is { id: string; label: string } => Boolean(tag));

    const removeKindOfBusiness = (id: string) => {
        setFieldValue(
            'kindOfBusinessIds',
            selectedKindOfBusinessIds.filter((existingId) => existingId !== id)
        );
    };

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="salutation"
                        label="Salutation"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        options={SALUTATION_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <VendorDirectorSelect
                        name="authorizedPersonId"
                        options={directorOptions}
                        placeholder={authorizedPersonPlaceholder(values.businessApplicationId, isLoadingDirectors)}
                        isDisabled={!values.businessApplicationId || isLoadingDirectors}
                        onSelectDirector={onSelectDirector}
                        onAddDirector={onAddDirector}
                    />
                </Col>

                <Col xs={24} sm={12}>
                    <TextInput name="licenseType" label="License Type" type="text" classes="h-10" isDisabled values={licenseType} />
                </Col>

                <Col xs={24}>
                    <Form.Item
                        label={<span title="">Fssai Search (Kind of Business)</span>}
                        colon={false}
                        required
                        validateStatus={kindOfBusinessError ? 'error' : ''}
                        help={kindOfBusinessError}
                    >
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={onOpenKindOfBusiness}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') onOpenKindOfBusiness();
                            }}
                            className={`min-h-10 w-full border rounded-[6px] px-3 py-[5px] flex items-center justify-between gap-2 cursor-pointer hover:border-[#ff4f4f] transition-colors ${
                                kindOfBusinessError ? 'border-[#ff4d4f]' : 'border-[#d9d9d9]'
                            }`}
                        >
                            <Flex wrap gap={6} className="flex-1 min-w-0">
                                {kindOfBusinessTags.length > 0 ? (
                                    kindOfBusinessTags.map(({ id, label }) => (
                                        <Tag
                                            key={id}
                                            closable
                                            onClose={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                removeKindOfBusiness(id);
                                            }}
                                        >
                                            {label}
                                        </Tag>
                                    ))
                                ) : (
                                    <Text type="secondary">Choose every category that matches how your business operates</Text>
                                )}
                            </Flex>
                            <SearchOutlined className="shrink-0 text-[#8c8c8c]" />
                        </div>
                    </Form.Item>
                </Col>

                <Col xs={24}>
                    <Form.Item
                        label={<span title="">Product Search</span>}
                        colon={false}
                        required
                        validateStatus={foodProductError ? 'error' : ''}
                        help={foodProductError}
                    >
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={onOpenFoodProducts}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') onOpenFoodProducts();
                            }}
                            className={`min-h-10 w-full border rounded-[6px] px-3 py-[5px] flex items-center justify-between gap-2 cursor-pointer hover:border-[#ff4f4f] transition-colors ${
                                foodProductError ? 'border-[#ff4d4f]' : 'border-[#d9d9d9]'
                            }`}
                        >
                            <Flex wrap gap={6} className="flex-1 min-w-0">
                                {selectedFoodProducts.length > 0 ? (
                                    selectedFoodProducts.map((product) => (
                                        <Tag
                                            key={product.id}
                                            closable
                                            onClose={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                onRemoveFoodProduct(product.id);
                                            }}
                                        >
                                            {product.name}
                                        </Tag>
                                    ))
                                ) : (
                                    <Text type="secondary">Choose every product covered under this license</Text>
                                )}
                            </Flex>
                            <SearchOutlined className="shrink-0 text-[#8c8c8c]" />
                        </div>
                    </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                    <SelectInput
                        name="filingMethod"
                        label="Filing Method"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        options={FILING_METHOD_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="numberOfYears"
                        label="No of Years"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        isDisabled={isTatkal}
                        options={NUMBER_OF_YEARS_OPTIONS}
                    />
                </Col>

                {isTatkal && (
                    <>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="gstin"
                                label="GSTIN"
                                type="text"
                                classes="h-10"
                                isRequired
                                maxLength={15}
                                convertToUppercase
                                allowAlphabetsAndNumbersOnly
                                placeholder="Enter GSTIN"
                            />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="cinLlpin"
                                label="CIN/LLPIN"
                                type="text"
                                classes="h-10"
                                isRequired
                                maxLength={21}
                                convertToUppercase
                                allowAlphabetsNumberAndSpecialCharacters={['-']}
                                placeholder="Enter CIN/LLPIN"
                            />
                        </Col>
                    </>
                )}
            </Row>
        </Form>
    );
};

export default FssaiLicenseBusinessInfoStep;
