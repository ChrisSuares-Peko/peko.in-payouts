import { useEffect } from 'react';

import { CheckCircleFilled, SearchOutlined } from '@ant-design/icons';
import { Col, Flex, Form, Row, Tag, Typography } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { VendorBusiness } from '../../apis';
import { FssaiFoodProduct, FssaiKindOfBusinessRow } from '../../apis/fssai';
import { FssaiApplicantDetailsValues } from '../../types';
import {
    FILING_METHOD_OPTIONS,
    NUMBER_OF_YEARS_OPTIONS,
    SALUTATION_OPTIONS,
} from '../../utils/fssaiForm';
import { ENTITY_TYPE_OPTIONS } from '../../utils/serviceDetailForm';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

const { Text } = Typography;

const authorizedPersonPlaceholder = (businessApplicationId: string, isLoadingDirectors: boolean): string => {
    if (!businessApplicationId) return 'Select a business first';
    if (isLoadingDirectors) return 'Loading directors…';
    return 'Select the authorized person';
};

interface FssaiBusinessInfoStepProps {
    businessOptions: { label: string; value: string }[];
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
    isPanVerifying: boolean;
    isPanVerified: boolean;
    onPanChange: (pan: string) => void;
}


const FssaiBusinessInfoStep = ({
    businessOptions,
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
    isPanVerifying,
    isPanVerified,
    onPanChange,
}: FssaiBusinessInfoStepProps) => {
    const { values, touched, errors, setFieldValue } = useFormikContext<FssaiApplicantDetailsValues>();
    const isTatkal = filingMethod === 'Tatkal';

   
    useEffect(() => {
        if (isTatkal && values.numberOfYears !== '1') setFieldValue('numberOfYears', '1');
    }, [isTatkal, values.numberOfYears, setFieldValue]);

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

    const handleBusinessChange = (value: string) => {
        const business = businesses.find((b) => String(b.application_id) === value);
        onSelectBusiness(business);
    };

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    {/* Same mechanism as Trademark Registration's own "Trademark Owner" dropdown /
                        IEC's own Business dropdown — picking a business prefills Entity Type and
                        the business name shown in the preview, via onSelectBusiness in the parent
                        page, and loads that business's own vendor directors below. */}
                    <SelectInput
                        name="businessApplicationId"
                        label="Business"
                        placeholder={isLoadingBusinesses ? 'Loading businesses…' : 'Select the business'}
                        classes="h-10"
                        isRequired
                        isDisabled={isLoadingBusinesses}
                        showSearch
                        options={businessOptions}
                        handleChange={handleBusinessChange}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="entityType"
                        label="Entity Type"
                        placeholder="Select the entity type"
                        classes="h-10"
                        isRequired
                        showSearch
                        options={ENTITY_TYPE_OPTIONS}
                    />
                </Col>
            </Row>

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

                <Col xs={24}>
                    
                    <Form.Item
                        label={<span title="">FSSAI License or Business Search</span>}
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
                                    <Text type="secondary">Search FSSAI License or Business</Text>
                                )}
                            </Flex>
                            <SearchOutlined className="shrink-0 text-[#8c8c8c]" />
                        </div>
                    </Form.Item>
                </Col>

                <Col xs={24} className="mt-3">
                    {/* Same Form.Item-wrapped convention as the Kind of Business field above — off
                        the matching foodProductIds Yup validation. */}
                    <Form.Item
                        label={<span title="">Search Food Products</span>}
                        colon={false}
                        required
                        validateStatus={foodProductError ? 'error' : ''}
                        help={foodProductError}
                    >
                        {/* Same field markup as the Kind of Business search above — a grey
                            placeholder-style field, not a Button, so both searches read the same. */}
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
                                    <Text type="secondary">Search Food Products</Text>
                                )}
                            </Flex>
                            <SearchOutlined className="shrink-0 text-[#8c8c8c]" />
                        </div>
                    </Form.Item>
                </Col>

                <Col xs={24} sm={12} className="mt-3">
                    <SelectInput
                        name="filingMethod"
                        label="Filing Method"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        options={FILING_METHOD_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12} className="mt-3">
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
                    <Col xs={24} sm={12}>
                        <TextInput
                            name="pan"
                            label="PAN Number"
                            type="text"
                            classes="h-10"
                            isRequired
                            maxLength={10}
                            convertToUppercase
                            placeholder="Enter PAN"
                            handleChange={onPanChange}
                            suffix={!isPanVerifying && isPanVerified ? <CheckCircleFilled style={{ color: '#22c55e' }} /> : undefined}
                        />
                    </Col>
                )}
            </Row>
        </Form>
    );
};

export default FssaiBusinessInfoStep;
