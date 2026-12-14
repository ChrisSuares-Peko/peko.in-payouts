import { useEffect, useState } from 'react';

import { Button, Form, Select, Skeleton, Typography } from 'antd';
import { Formik } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';
import ConfirmActionModal from '@domains/dashboard/corporateCards/components/common/ConfirmActionModal';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import DocumentSlotCard from './DocumentSlotCard';
import PeopleKycDrawer from './PeopleKycDrawer';
import { RequiredLabel, StepCard, StepHeading } from './StepLayout';
import { getDocuments } from '../../api/onboardingApi';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import { useStuckUploads } from '../../hooks/useStuckUploads';
import {
    BusinessAddressValues,
    GOOGLE_PIN_MAX,
    businessAddressSchema,
} from '../../schema/onboardingSchemas';
import { OnboardingChecklist, OnboardingStatus, OvdType } from '../../types/onboarding';
import {
    DOCUMENT_GUIDELINES,
    ONBOARDING_POLL_INTERVAL_MS,
    OVD_TYPE_OPTIONS,
    checklistSlots,
    documentProgress,
    isDocumentDone,
} from '../../utils/onboarding';
import { peopleKycConfigFor } from '../../utils/peopleKyc';
import LoadFailed from '../common/LoadFailed';

const { Text, Title } = Typography;

const UPLOADS_IN_PROGRESS_MESSAGE = 'Your documents are being uploaded. Please wait.';

interface DocumentsStepProps {
    status: OnboardingStatus;
    isSaving: boolean;
    actions: CtrlPayOnboarding['actions'];
    onBack: () => void;
}

const subtitleFor = (status: OnboardingStatus, checklist: OnboardingChecklist | null): string => {
    const business = status.application?.customerName;
    const entityType =
        checklist?.constitutionDescription ?? status.application?.constitutionDescription;
    if (business && entityType) return `Attach the documents for ${business} (${entityType}).`;
    if (business) return `Attach the documents for ${business}.`;
    return 'Attach the documents CTRLPay needs to verify your business.';
};

const DocumentsStep = ({ status, isSaving, actions, onBack }: DocumentsStepProps) => {
    const { data: checklist, isLoading, refresh, retry } = useCtrlPayResource(getDocuments);
    const [ovdType, setOvdType] = useState<OvdType | undefined>();
    const [confirmingBack, setConfirmingBack] = useState(false);
    const [peopleKycSlot, setPeopleKycSlot] = useState<string | null>(null);
    const slots = checklist ? checklistSlots(checklist) : [];
    const uploading = slots.some(doc => doc.status === 'PROCESSING');
    const { stuck, reset: resetStuckTimer } = useStuckUploads(slots);
    const dispatch = useAppDispatch();

    /** Submit stays enabled; explain why it can't go through yet instead of greying it out. */
    const blockedSubmitMessage = (): string | null => {
        if (!checklist) return 'We could not load your document checklist. Please try again.';
        if (uploading) return UPLOADS_IN_PROGRESS_MESSAGE;
        if (!checklist.complete) return 'Please attach every required document before submitting.';
        return null;
    };

    const handleSubmit = (submitForm: () => Promise<unknown>) => {
        const message = blockedSubmitMessage();
        if (message) {
            dispatch(showToast({ variant: 'info', description: message }));
            return;
        }
        submitForm();
    };

    useEffect(() => {
        if (checklist?.ovd.ovdType) setOvdType(checklist.ovd.ovdType);
    }, [checklist?.ovd.ovdType]);

    useEffect(() => {
        if (!uploading) return undefined;
        const timer = window.setInterval(() => {
            refresh();
        }, ONBOARDING_POLL_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, [uploading, refresh]);

    const upload = async (fileName: string, file: File, type?: OvdType): Promise<boolean> => {
        const uploaded = await actions.uploadDocument(fileName, file, type);
        if (uploaded) {
            resetStuckTimer(fileName);
            refresh();
        }
        return uploaded;
    };

    const withdraw = async (fileName: string) => {
        if (await actions.withdrawDocument(fileName)) refresh();
    };

    const renderChecklist = (current: OnboardingChecklist) => {
        const { done, total } = documentProgress(current);
        return (
            <>
                <div className="flex items-center justify-between gap-3">
                    <Text className="text-sm font-medium text-textHeadings">
                        {current.requirement === 'any'
                            ? 'PAN card and any one business proof'
                            : 'Required documents'}
                    </Text>
                    <Text className="shrink-0 text-xs text-textGreyLight">
                        {done} of {total} uploaded
                    </Text>
                </div>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {[current.panCard, ...current.entityDocuments].map(doc => {
                        const peopleKyc = peopleKycConfigFor(doc.fileName);
                        return (
                            <DocumentSlotCard
                                key={doc.fileName}
                                doc={doc}
                                isSaving={isSaving}
                                stuck={stuck.has(doc.fileName)}
                                onUpload={(fileName, file) => upload(fileName, file)}
                                onAttach={
                                    peopleKyc ? () => setPeopleKycSlot(doc.fileName) : undefined
                                }
                                onWithdraw={withdraw}
                                onView={actions.viewDocument}
                            />
                        );
                    })}
                    {current.ovd.required && (
                        <DocumentSlotCard
                            doc={current.ovd}
                            isSaving={isSaving}
                            stuck={stuck.has(current.ovd.fileName)}
                            disabled={!ovdType}
                            onUpload={(fileName, file) => upload(fileName, file, ovdType)}
                            onWithdraw={withdraw}
                            onView={actions.viewDocument}
                            extra={
                                <Select
                                    size="small"
                                    placeholder="Which document?"
                                    aria-label="Type of identity document"
                                    options={OVD_TYPE_OPTIONS}
                                    value={ovdType}
                                    onChange={setOvdType}
                                    disabled={isDocumentDone(current.ovd)}
                                    className="w-full sm:w-56"
                                />
                            }
                        />
                    )}
                    {current.ovdBack.required && (
                        <DocumentSlotCard
                            doc={current.ovdBack}
                            isSaving={isSaving}
                            stuck={stuck.has(current.ovdBack.fileName)}
                            onUpload={(fileName, file) => upload(fileName, file)}
                            onWithdraw={withdraw}
                            onView={actions.viewDocument}
                        />
                    )}
                </div>
                {stuck.size > 0 && (
                    <Text className="text-xs font-medium text-warning">
                        Some uploads are taking longer than expected. Tap Replace on the highlighted
                        documents to upload them again.
                    </Text>
                )}
                {uploading && stuck.size === 0 && (
                    <Text className="text-xs text-textBody">
                        New uploads take a minute or two to finish. This list updates on its own.
                    </Text>
                )}
                {current.entityDocuments.map(doc => {
                    const peopleKyc = peopleKycConfigFor(doc.fileName);
                    return (
                        peopleKyc && (
                            <PeopleKycDrawer
                                key={doc.fileName}
                                open={peopleKycSlot === doc.fileName}
                                config={peopleKyc}
                                onClose={() => setPeopleKycSlot(null)}
                                onUpload={file => upload(doc.fileName, file)}
                            />
                        )
                    );
                })}
            </>
        );
    };

    return (
        <div className="flex flex-col gap-5">
            <StepHeading
                title="Upload your documents"
                subtitle={subtitleFor(status, checklist)}
                onBack={() => setConfirmingBack(true)}
            />
            <StepCard>
                {isLoading && <Skeleton active paragraph={{ rows: 6 }} />}
                {!isLoading && !checklist && (
                    <LoadFailed
                        message="We could not load your document checklist."
                        onRetry={retry}
                    />
                )}
                {!isLoading && checklist && renderChecklist(checklist)}
                <ul className="m-0 grid list-disc grid-cols-1 gap-x-8 gap-y-1 pl-4 text-xs text-textBody sm:grid-cols-2">
                    {DOCUMENT_GUIDELINES.map(line => (
                        <li key={line}>{line}</li>
                    ))}
                </ul>
                <Formik<BusinessAddressValues>
                    initialValues={{ address: '', pincode: '', googlePin: '' }}
                    validationSchema={businessAddressSchema}
                    validateOnMount
                    onSubmit={async values => {
                        await actions.submitApplication(values);
                    }}
                >
                    {({ submitForm }) => (
                        <Form
                            layout="vertical"
                            onFinish={() => handleSubmit(submitForm)}
                            className="flex flex-col gap-4"
                        >
                            <div className="flex flex-col gap-3 border-t border-borderDivider pt-4">
                                <Title level={5} className="!mb-0 !text-sm !text-textHeadings">
                                    Place of business
                                </Title>
                                <Text className="text-xs text-textBody">
                                    CTRLPay may visit this address to verify the business.
                                </Text>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_160px]">
                                    <div className="flex flex-col gap-1.5">
                                        <RequiredLabel label="Address" />
                                        <TextInput
                                            name="address"
                                            type="text"
                                            placeholder="Building, street, area, city"
                                            maxLength={250}
                                            formItemClass="!mb-0"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <RequiredLabel label="PIN code" />
                                        <TextInput
                                            name="pincode"
                                            type="text"
                                            placeholder="400013"
                                            inputMode="numeric"
                                            allowNumbersOnly
                                            maxLength={6}
                                            formItemClass="!mb-0"
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Text className="text-sm font-medium text-textHeadings">
                                        Google Maps link{' '}
                                        <span className="font-normal text-textGreyLight">
                                            (optional)
                                        </span>
                                    </Text>
                                    <TextInput
                                        name="googlePin"
                                        type="text"
                                        placeholder="https://maps.app.goo.gl/..."
                                        inputMode="url"
                                        maxLength={GOOGLE_PIN_MAX}
                                        formItemClass="!mb-0"
                                    />
                                    <Text className="text-xs text-textGreyLight">
                                        A pin to the premises helps the representative find you.
                                    </Text>
                                </div>
                            </div>
                            <div className="flex flex-col gap-2 border-t border-borderDivider pt-4 sm:flex-row sm:items-center sm:justify-between">
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    loading={isSaving}
                                    className="!h-11 w-full font-medium sm:w-auto sm:!px-6"
                                >
                                    Submit for verification
                                </Button>
                            </div>
                        </Form>
                    )}
                </Formik>
            </StepCard>
            <ConfirmActionModal
                open={confirmingBack}
                title="Search the PAN again?"
                description="PAN searches are limited. Go back only if the PAN or the mobile number was entered wrongly."
                confirmLabel="Search again"
                onCancel={() => setConfirmingBack(false)}
                onConfirm={() => {
                    setConfirmingBack(false);
                    onBack();
                }}
            />
        </div>
    );
};

export default DocumentsStep;
