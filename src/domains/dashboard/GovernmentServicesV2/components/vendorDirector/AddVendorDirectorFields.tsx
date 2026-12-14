import { useEffect, useRef, useState } from 'react';

import { CheckCircleFilled, LoadingOutlined } from '@ant-design/icons';
import { Col, Form, Row } from 'antd';
import dayjs from 'dayjs';
import { Form as FormikForm, useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { COUNTRIES } from '@domains/dashboard/BusinessRegistration/utils/countries';
import { parsePanHolder } from '@domains/dashboard/BusinessRegistration/utils/pan';
import { NATIONALITY_OPTIONS } from '@domains/dashboard/BusinessRegistration/utils/proprietorKyc';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { verifyVendorPanApi } from '../../apis';
import { OCCUPATION_OPTIONS, QUALIFICATION_OPTIONS, SALUTATION_OPTIONS } from '../../utils/vendorDirector';

export const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export interface AddDirectorFormValues {
    nationality: string;
    pan: string;
    passportNumber: string;
    citizenship: string;
    residency: string;
    relationship: string;
    firstName: string;
    lastName: string;
    salutation: string;
    dob: string;
    qualification: string;
    occupation: string;
    email: string;
    mobile: string;
}

interface AddDirectorFieldsProps {
    relationshipOptions: { label: string; value: string }[];
    userId?: number;
    role?: string;
    indianOnly?: boolean;
}

// Same identity swap as Business Registration's PersonIdentityFields: PAN for an Indian, passport +
// citizenship for a foreign national — IndiaFilings picks the KYC papers from the citizenship.
const AddVendorDirectorFields = ({ relationshipOptions, userId, role, indianOnly }: AddDirectorFieldsProps) => {
    const { values, setFieldValue } = useFormikContext<AddDirectorFormValues>();
    const dispatch = useAppDispatch();
    const fullName = [values.salutation, values.firstName, values.lastName].filter(Boolean).join(' ');
    const isForeign = !indianOnly && values.nationality === 'foreign';

    const [isVerifyingPan, setIsVerifyingPan] = useState(false);
    const [verifiedPan, setVerifiedPan] = useState('');
    // Seeded empty so a freshly-opened modal doesn't verify until the person actually types a PAN.
    const lastLookedUp = useRef('');

    const pan = isForeign ? '' : values.pan.trim().toUpperCase();
    const isPanVerified = Boolean(pan) && pan === verifiedPan;

    useEffect(() => {
        if (!panRegex.test(pan)) {
            lastLookedUp.current = '';
            return undefined;
        }
        if (pan === lastLookedUp.current) return undefined;
        if (userId == null || !role) return undefined;
        lastLookedUp.current = pan;
        let active = true;
        setIsVerifyingPan(true);
        verifyVendorPanApi(userId, role, pan)
            .then((res) => {
                if (!active) return;
                setIsVerifyingPan(false);
                const holder = res ? parsePanHolder(res) : null;
                if (!holder) {
                    lastLookedUp.current = '';
                    dispatch(showToast({ description: 'Could not verify this PAN', variant: 'error' }));
                    return;
                }
                // No middle name field here — fold it into the first name, same as PanField.tsx.
                if (holder.firstName || holder.middleName) {
                    setFieldValue('firstName', [holder.firstName, holder.middleName].filter(Boolean).join(' '));
                }
                if (holder.lastName) setFieldValue('lastName', holder.lastName);
                setVerifiedPan(pan);
                dispatch(
                    showToast({
                        description: holder.fullName ? `PAN verified — ${holder.fullName}` : 'PAN verified',
                        variant: 'success',
                    })
                );
            })
            .catch(() => {
                if (active) setIsVerifyingPan(false);
            });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pan]);

    const renderPanSuffix = () => {
        if (isPanVerified) return <CheckCircleFilled className="text-[#52c41a]" />;
        if (isVerifyingPan) return <LoadingOutlined className="text-[#ff4f4f]" />;
        return null;
    };

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <FormikForm className="flex flex-col gap-3">
                <Row gutter={[16, 8]}>
                    {!indianOnly && (
                        <Col xs={24} sm={12}>
                            <SelectInput name="nationality" label="Nationality" placeholder="Select nationality" isRequired options={NATIONALITY_OPTIONS} />
                        </Col>
                    )}
                    <Col xs={24} sm={12}>
                        <SelectInput name="relationship" label="Promoter Type" placeholder="Please Select" isRequired options={relationshipOptions} />
                    </Col>
                </Row>
                <Row gutter={[16, 8]}>
                    {isForeign ? (
                        <>
                            <Col xs={24} sm={12}>
                                <TextInput name="passportNumber" label="Passport Number" type="text" isRequired convertToUppercase placeholder="Enter passport number" />
                            </Col>
                            <Col xs={24} sm={12}>
                                <SelectInput name="citizenship" label="Country of Citizenship" placeholder="Select country" showSearch isRequired options={COUNTRIES} />
                            </Col>
                        </>
                    ) : (
                        <Col xs={24} sm={12}>
                            <TextInput name="pan" label="PAN" type="text" isRequired convertToUppercase placeholder="Enter PAN" suffix={renderPanSuffix()} />
                        </Col>
                    )}
                    {/* Where the person lives — independent of nationality, as in Business Registration. */}
                    <Col xs={24} sm={12}>
                        <SelectInput name="residency" label="Country of Residence" placeholder="Select country" showSearch isRequired options={COUNTRIES} />
                    </Col>
                </Row>
                <Row gutter={[16, 8]}>
                    <Col xs={24} sm={12}>
                        <TextInput name="firstName" label="First Name" type="text" isRequired placeholder="Enter first name" />
                    </Col>
                    <Col xs={24} sm={12}>
                        <TextInput name="lastName" label="Last Name" type="text" isRequired placeholder="Enter last name" />
                    </Col>
                </Row>
                <Row gutter={[16, 8]}>
                    <Col xs={24} sm={12}>
                        <SelectInput name="salutation" label="Salutation" placeholder="Select" isRequired options={SALUTATION_OPTIONS} />
                    </Col>
                    <Col xs={24} sm={12}>
                        <TextInput name="fullName" label="Full Name" type="text" isRequired isDisabled values={fullName} placeholder="Auto-filled from Salutation, First & Last Name" />
                    </Col>
                </Row>
                <Row gutter={[16, 8]}>
                    <Col xs={24} sm={12}>
                        <DatePickerInput name="dob" label="Date of Birth" placeholder="Select date of birth" isRequired maxDate={dayjs().subtract(18, 'years')} format="DD-MM-YYYY" disabledDate={(current) => current && current > dayjs().subtract(18, 'years').endOf('day')} />
                    </Col>
                    <Col xs={24} sm={12}>
                        <SelectInput name="qualification" label="Qualification" placeholder="Please Select" isRequired options={QUALIFICATION_OPTIONS} />
                    </Col>
                </Row>
                <Row gutter={[16, 8]}>
                    <Col xs={24} sm={12}>
                        <SelectInput name="occupation" label="Occupation" placeholder="Please Select" isRequired options={OCCUPATION_OPTIONS} />
                    </Col>
                    <Col xs={24} sm={12}>
                        <TextInput name="email" label="Email" type="email" isRequired placeholder="Enter email address" />
                    </Col>
                </Row>
                <Row gutter={[16, 8]}>
                    <Col xs={24} sm={12}>
                        <TextInput name="mobile" label="Mobile Number" type="text" isRequired placeholder="Enter 10-digit mobile number" allowNumbersOnly maxLength={10} />
                    </Col>
                </Row>
            </FormikForm>
        </Form>
    );
};

export default AddVendorDirectorFields;
