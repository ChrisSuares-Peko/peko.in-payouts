import { useEffect, useRef, useState } from 'react';

import { CheckCircleFilled, LoadingOutlined } from '@ant-design/icons';
import { Col, Form, Row, Select, Typography } from 'antd';
import { useField, useFormikContext } from 'formik';

import MultiSelectInput from '@components/atomic/inputs/MultiSelectInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { checkGstStatusApi, HsnCodeResult } from '../../apis';
import { GstAmendmentValues } from '../../types';
import {
    AMENDMENT_SALUTATION_OPTIONS,
    AMENDMENT_TYPE_OPTIONS,
    APOB_ADDRESS_CHANGE,
    BUSINESS_ACTIVITY_CHANGE,
} from '../../utils/gstAmendmentForm';
import { NATURE_OF_BUSINESS_ACTIVITY_OPTIONS } from '../../utils/gstForm';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

const { Text } = Typography;

const MAX_HSN_SELECTIONS = 5;
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

interface AmendmentDetailsStepProps {
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectDirector: (directorId: string) => void;
    onAddDirector: () => void;
    hsnSearchResults: HsnCodeResult[];
    isSearchingHsn: boolean;
    onHsnSearch: (searchTerm: string) => void;
    // Same page/catalog entry as GST Amendment (see utils/gstAmendmentForm.ts's
    // isGstAmendmentService) — Additional Place of Address always applies for Revocation,
    // regardless of amendmentTypes.
    isRevocation: boolean;
    userId: number;
    role: string;
    onGstinVerifiedChange: (verified: boolean) => void;
}

// Goods (HSN) multi-search bound to Formik's hsnItems — same Select-based search pattern
// GstInformationStep.tsx (GST Registration's own Step 3) uses, trimmed to just HSN since the docx's
// "Top 5 - Goods & Services" field isn't split into separate HSN/SAC sub-fields the way
// Registration's own is.
const HsnMultiSelect = ({
    hsnSearchResults,
    isSearchingHsn,
    onHsnSearch,
}: {
    hsnSearchResults: HsnCodeResult[];
    isSearchingHsn: boolean;
    onHsnSearch: (searchTerm: string) => void;
}) => {
    const [field, , helpers] = useField<GstAmendmentValues['hsnItems']>('hsnItems');
    const selectedCodes = field.value.map(item => item.code);
    const options = [
        ...field.value
            .filter(item => !hsnSearchResults.some(result => result.code === item.code))
            .map(item => ({ value: item.code, label: `HSN - ${item.code} - ${item.description}` })),
        ...hsnSearchResults.map(result => ({ value: result.code, label: result.display })),
    ];

    const handleChange = (codes: string[]) => {
        const byCode = new Map([
            ...field.value.map(item => [item.code, item] as const),
            ...hsnSearchResults.map(result => [result.code, { code: result.code, description: result.description }] as const),
        ]);
        helpers.setValue(codes.slice(0, MAX_HSN_SELECTIONS).map(code => byCode.get(code) ?? { code, description: '' }));
    };

    return (
        <Col xs={24}>
            <Text className="text-sm" style={{ color: '#595959' }}>
                Top 5 - Goods &amp; Services <span style={{ color: '#FF3A3A' }}>*</span>
            </Text>
            <Select
                mode="multiple"
                allowClear
                showSearch
                filterOption={false}
                placeholder="Search and select up to 5 HSN codes"
                style={{ width: '100%' }}
                loading={isSearchingHsn}
                value={selectedCodes}
                options={options}
                onSearch={onHsnSearch}
                onChange={handleChange}
                notFoundContent={isSearchingHsn ? 'Searching…' : 'Type to search HSN codes'}
            />
            <Text className="text-sm" style={{ color: '#8C8C8C' }}>
                {selectedCodes.length}/{MAX_HSN_SELECTIONS} selected
            </Text>
        </Col>
    );
};

// Amendment Details (GST_Amendment_Work_Flow.docx §A1/§B) — every field on one scrollable screen,
// same as the docx's own screenshot (its "steps" are conceptual groupings, not separate wizard
// pages). Authorized Person uses the common vendor-director picker (same as Cancellation's own
// Details step). Nature of Business Activity + Top 5 - Goods & Services only show when
// 'Business Activity Change' is selected; Additional Place of Address only when 'APOB Address
// Change' is selected (docx §A2/§E3).
const AmendmentDetailsStep = ({
    directorOptions,
    isLoadingDirectors,
    onSelectDirector,
    onAddDirector,
    hsnSearchResults,
    isSearchingHsn,
    onHsnSearch,
    isRevocation,
    userId,
    role,
    onGstinVerifiedChange,
}: AmendmentDetailsStepProps) => {
    const { values } = useFormikContext<GstAmendmentValues>();
    const showBusinessActivityFields = values.amendmentTypes.includes(BUSINESS_ACTIVITY_CHANGE);
    const showApobField = isRevocation || values.amendmentTypes.includes(APOB_ADDRESS_CHANGE);

    const [isVerifyingGstin, setIsVerifyingGstin] = useState(false);
    const [verifiedGstin, setVerifiedGstin] = useState('');
    const lastCheckedGstin = useRef('');

    const gstin = values.gstin.trim().toUpperCase();
    const isGstinVerified = Boolean(gstin) && gstin === verifiedGstin;

    useEffect(() => {
        if (!gstinRegex.test(gstin)) {
            lastCheckedGstin.current = '';
            onGstinVerifiedChange(false);
            return undefined;
        }
        if (gstin === lastCheckedGstin.current) return undefined;
        lastCheckedGstin.current = gstin;
        let active = true;
        setIsVerifyingGstin(true);
        checkGstStatusApi(userId, role, gstin).then(result => {
            if (!active) return;
            setIsVerifyingGstin(false);
            if ('verified' in result) {
                setVerifiedGstin(gstin);
                onGstinVerifiedChange(true);
                return;
            }
            lastCheckedGstin.current = '';
            onGstinVerifiedChange(false);
        });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gstin]);

    const renderGstinSuffix = () => {
        if (isGstinVerified) return <CheckCircleFilled className="text-[#52c41a]" />;
        if (isVerifyingGstin) return <LoadingOutlined className="text-[#ff4f4f]" />;
        return null;
    };

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            
            <div style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', left: -9999 }}>
                <input type="text" name="fakeusernameremembered" tabIndex={-1} aria-hidden />
                <input type="password" name="fakepasswordremembered" tabIndex={-1} aria-hidden />
            </div>
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="salutation"
                        label="Salutation"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        options={AMENDMENT_SALUTATION_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <VendorDirectorSelect
                        name="selectedDirectorId"
                        label="Authorized Person"
                        placeholder={isLoadingDirectors ? 'Loading…' : 'Select the authorized person'}
                        isDisabled={isLoadingDirectors}
                        options={directorOptions}
                        onSelectDirector={onSelectDirector}
                        onAddDirector={onAddDirector}
                    />
                </Col>
                <Col xs={24}>
                    <TextInput
                        name="gstin"
                        label="GSTIN Number"
                        type="text"
                        classes="h-10"
                        isRequired
                        maxLength={15}
                        convertToUppercase
                        placeholder="Enter the GSTIN"
                        suffix={renderGstinSuffix()}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="gstUserId"
                        label="GST User Id"
                        type="text"
                        classes="h-10"
                        placeholder="Optional"
                        autoComplete="off"
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="gstPassword"
                        label="GST Password"
                        type="password"
                        classes="h-10"
                        placeholder="Optional"
                        autoComplete="off"
                    />
                </Col>
                <Col xs={24}>
                    <MultiSelectInput
                        name="amendmentTypes"
                        label="Amendment Type"
                        placeholder="Select one or more"
                        isRequired
                        options={AMENDMENT_TYPE_OPTIONS}
                    />
                </Col>
                <Col xs={24}>
                    <TextAreaInput
                        name="reasonForAmendment"
                        label="Reason for Amendment"
                        placeholder="Describe the reason for this amendment"
                        isRequired
                        minRows={4}
                    />
                </Col>
                {showBusinessActivityFields && (
                    <>
                        <Col xs={24}>
                            <MultiSelectInput
                                name="natureOfBusinessActivity"
                                label="Nature of Business Activity"
                                placeholder="Select one or more"
                                isRequired
                                options={NATURE_OF_BUSINESS_ACTIVITY_OPTIONS}
                            />
                        </Col>
                        <HsnMultiSelect
                            hsnSearchResults={hsnSearchResults}
                            isSearchingHsn={isSearchingHsn}
                            onHsnSearch={onHsnSearch}
                        />
                    </>
                )}
                {showApobField && (
                    <Col xs={24}>
                        <TextAreaInput
                            name="additionalPlaceOfAddress"
                            label="Additional Place of Address"
                            placeholder="Enter the additional place of address"
                            isRequired
                            minRows={3}
                        />
                    </Col>
                )}
            </Row>
        </Form>
    );
};

export default AmendmentDetailsStep;
