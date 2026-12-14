import { useEffect, useRef, useState } from 'react';

import { CheckCircleFilled, LoadingOutlined } from '@ant-design/icons';
import { Button, Col, Form as AntForm, Modal, Row } from 'antd';
import { Form, Formik, useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { parsePanHolder } from '@domains/dashboard/BusinessRegistration/utils/pan';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { verifyVendorPanApi } from '../../apis';
import { gstAuthorizedPersonSchema } from '../../schema';
import { GstAuthorizedPerson } from '../../types';
import {
    EMPTY_AUTHORIZED_PERSON,
    GST_RELATIONSHIP_OPTIONS,
    GST_SALUTATION_OPTIONS,
} from '../../utils/gstForm';

type AuthorizedPersonFormValues = Omit<GstAuthorizedPerson, 'key'>;

const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

interface AuthorizedPersonFieldsProps {
    userId?: number;
    role?: string;
}

// PAN-verify-and-prefill, same pattern as AddVendorDirectorModal.tsx's AddDirectorFields — only
// `fullName` is prefilled here (not split first/last) since GstAuthorizedPerson has a single
// combined name field, unlike VendorDirector.
const AuthorizedPersonFields = ({ userId, role }: AuthorizedPersonFieldsProps) => {
    const { values, setFieldValue } = useFormikContext<AuthorizedPersonFormValues>();
    const dispatch = useAppDispatch();

    const [isVerifyingPan, setIsVerifyingPan] = useState(false);
    const [verifiedPan, setVerifiedPan] = useState('');
    const lastLookedUp = useRef('');

    const pan = values.pan.trim().toUpperCase();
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
            .then(res => {
                if (!active) return;
                setIsVerifyingPan(false);
                const holder = res ? parsePanHolder(res) : null;
                if (!holder) {
                    lastLookedUp.current = '';
                    dispatch(showToast({ description: 'Could not verify this PAN', variant: 'error' }));
                    return;
                }
                if (holder.fullName) setFieldValue('fullName', holder.fullName);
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
        <Row gutter={[16, 8]}>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="salutation"
                    label="Salutation"
                    placeholder="Select"
                    classes="h-10"
                    isRequired
                    options={GST_SALUTATION_OPTIONS}
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="pan"
                    label="PAN Number"
                    type="text"
                    classes="h-10"
                    isRequired
                    maxLength={10}
                    convertToUppercase
                    placeholder="e.g., ABCDE1234F"
                    suffix={renderPanSuffix()}
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="fullName"
                    label="Full Name"
                    type="text"
                    classes="h-10"
                    isRequired
                    placeholder="Enter full name"
                />
            </Col>
            <Col xs={24} sm={12}>
                <DatePickerInput
                    name="dob"
                    label="Date of Birth"
                    placeholder="Select date of birth"
                    isRequired
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="mobile"
                    label="Mobile Number"
                    type="text"
                    classes="h-10"
                    isRequired
                    allowNumbersOnly
                    maxLength={10}
                    placeholder="e.g., 9876543210"
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="email"
                    label="Email"
                    type="text"
                    classes="h-10"
                    isRequired
                    placeholder="e.g., joseph@example.com"
                />
            </Col>
            <Col xs={24}>
                <SelectInput
                    name="relationship"
                    label="Relationship"
                    placeholder="e.g., Director, Partner, Proprietor"
                    classes="h-10"
                    isRequired
                    options={GST_RELATIONSHIP_OPTIONS}
                />
            </Col>
        </Row>
    );
};

interface AuthorizedPersonModalProps {
    open: boolean;
    // null = "Add" mode (starts blank); a person's own field values = "Edit" mode.
    initialValues: AuthorizedPersonFormValues | null;
    userId?: number;
    role?: string;
    onClose: () => void;
    onSubmit: (values: AuthorizedPersonFormValues) => void;
}

// Step 1's Authorized Persons list is add/edit-via-modal, preview-only in the step itself (per the
// confirmed design) — every person that reaches authorizedPersons[] has already passed
// gstAuthorizedPersonSchema here, so the array-level schema on Next can never find an incomplete
// entry hiding behind whichever person the dropdown currently has selected.
const AuthorizedPersonModal = ({
    open,
    initialValues,
    userId,
    role,
    onClose,
    onSubmit,
}: AuthorizedPersonModalProps) => {
    const isEditMode = initialValues !== null;

    const handleSubmit = (values: AuthorizedPersonFormValues) => {
        onSubmit(values);
        onClose();
    };

    return (
        <Modal
            open={open}
            onCancel={onClose}
            footer={null}
            destroyOnClose
            width={560}
            title={isEditMode ? 'Edit Authorized Person' : 'Add Authorized Person'}
        >
            <Formik<AuthorizedPersonFormValues>
                initialValues={initialValues ?? EMPTY_AUTHORIZED_PERSON}
                validationSchema={gstAuthorizedPersonSchema}
                onSubmit={handleSubmit}
                enableReinitialize
            >
                <Form className="mt-4">
                    <AntForm layout="vertical" component={false}>
                        <AuthorizedPersonFields userId={userId} role={role} />
                    </AntForm>
                    <div className="flex justify-end gap-3 mt-4">
                        <Button onClick={onClose} className="!h-10 !px-5">
                            Cancel
                        </Button>
                        <Button type="primary" htmlType="submit" className="!h-10 !px-5">
                            {isEditMode ? 'Save' : 'Add Person'}
                        </Button>
                    </div>
                </Form>
            </Formik>
        </Modal>
    );
};

export default AuthorizedPersonModal;
