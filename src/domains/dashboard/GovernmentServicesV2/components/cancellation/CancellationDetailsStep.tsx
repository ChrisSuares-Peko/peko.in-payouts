import { useEffect, useRef, useState } from 'react';

import { CheckCircleFilled, LoadingOutlined } from '@ant-design/icons';
import { Col, Form, Row } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { checkGstStatusApi } from '../../apis';
import { GstCancellationValues } from '../../types';
import { CANCELLATION_SALUTATION_OPTIONS } from '../../utils/gstCancellationForm';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

interface CancellationDetailsStepProps {
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectDirector: (directorId: string) => void;
    onAddDirector: () => void;
    userId: number;
    role: string;
    onVerifiedChange: (verified: boolean) => void;
}

// Step 1 (GST_Registration_Cancellation_Work_Flow.docx §A1/§B) — exactly the 3 fields the docx's
// screenshot shows. Which business/GSTIN this cancels is decided earlier, on the pre-payment
// ServiceProfileForm's Select Business dropdown (GST_Cancellation_Implementation_Plan.md §5.3) —
// it isn't re-shown here since the docx's own Step 1 screenshot has no business picker, only the
// read-only Business Name in the Review summary.
//
// Authorized Person uses the common vendor-director picker (VendorDirectorSelect +
// AddVendorDirectorModal, wired up in GstCancellationForm.tsx/useCancellationApplicationData.ts) —
// same component every other GovernmentServicesV2 form will share, not a GST-Cancellation-specific
// one.
//
// GSTIN status check — same PAN-verify-and-prefill pattern as AuthorizedPersonModal.tsx's own PAN
// field: verifies once the value matches the GSTIN shape, surfaces a checkmark/spinner suffix, and
// only counts as "verified" when the vendor reports status 1 AND gstin_status 'Active' — GST
// Cancellation can't proceed against a GSTIN that's already cancelled/suspended or doesn't exist.
const CancellationDetailsStep = ({
    directorOptions,
    isLoadingDirectors,
    onSelectDirector,
    onAddDirector,
    userId,
    role,
    onVerifiedChange,
}: CancellationDetailsStepProps) => {
    const { values } = useFormikContext<GstCancellationValues>();

    const [isVerifyingGstin, setIsVerifyingGstin] = useState(false);
    const [verifiedGstin, setVerifiedGstin] = useState('');
    const lastCheckedGstin = useRef('');

    const gstin = values.gstin.trim().toUpperCase();
    const isGstinVerified = Boolean(gstin) && gstin === verifiedGstin;

    useEffect(() => {
        if (!gstinRegex.test(gstin)) {
            lastCheckedGstin.current = '';
            onVerifiedChange(false);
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
                onVerifiedChange(true);
                return;
            }
            lastCheckedGstin.current = '';
            onVerifiedChange(false);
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
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="salutation"
                        label="Salutation"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        options={CANCELLATION_SALUTATION_OPTIONS}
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
                        label="GSTIN"
                        type="text"
                        classes="h-10"
                        isRequired
                        maxLength={15}
                        convertToUppercase
                        placeholder="e.g., 29ABCDE1234F1Z5"
                        suffix={renderGstinSuffix()}
                    />
                </Col>
                <Col xs={24}>
                    <TextAreaInput
                        name="reasonForCancellation"
                        label="Reason for Cancellation"
                        placeholder="Describe the reason for cancelling this GST registration"
                        isRequired
                        minRows={4}
                    />
                </Col>
            </Row>
        </Form>
    );
};

export default CancellationDetailsStep;
