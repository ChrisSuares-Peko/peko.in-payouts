import { CSSProperties, useEffect, useState } from 'react';

import { Button, Flex } from 'antd';
import { FormikErrors } from 'formik';
import { NavigateFunction } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import ApplicantDetailsStep from './ApplicantDetailsStep';
import ContactDetailsStep, { TanDocField, TanDocument, TanDocumentKey } from './ContactDetailsStep';
import ReviewStep from './ReviewStep';
import { VendorDirector, VendorServiceDocument, addVendorDirectorApi, getPeopleKycDocumentsApi, uploadVendorServiceDocumentApi } from '../../apis';
import { TanBusinessContext } from '../../hooks/useTanApplicationData';
import useTanFormActions from '../../hooks/useTanFormActions';
import { Service, TanFormValues } from '../../types';
import { getTanRequiredBusinessDocuments } from '../../utils/tanForm';
import { RELATIONSHIP_OPTIONS } from '../../utils/vendorDirector';
import RelationshipManagerCard from '../RelationshipManagerCard';
import AddVendorDirectorModal from '../vendorDirector/AddVendorDirectorModal';

interface TanFormBodyProps {
    values: TanFormValues;
    setFieldValue: (field: string, value: unknown) => void;
    validateForm: () => Promise<FormikErrors<TanFormValues>>;
    setTouched: (touched: Record<string, boolean>, shouldValidate?: boolean) => void;
    setErrors: (errors: FormikErrors<TanFormValues>) => void;
    userId: number;
    role: string;
    selectedService: Service;
    applicationRowId: number | null;
    engagementId: string | null;
    vendorGid: string | null;
    vendorApplicationId: string | null;
    businessContext: TanBusinessContext;
    apiPeople: { label: string; value: string; peopleId: string }[];
    isLoadingPeople: boolean;
    vendorDocuments: VendorServiceDocument[];
    isLoadingVendorDocuments: boolean;
    currentStep: number;
    setCurrentStep: (step: number) => void;
    navigate: NavigateFunction;
    goBack: () => void;
}

const CARD_STYLE: CSSProperties = {
    border: '1px solid #F0F0F0',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
    padding: 24,
};

const TanFormBody = ({
    values,
    setFieldValue,
    validateForm,
    setTouched,
    setErrors,
    userId,
    role,
    selectedService,
    applicationRowId,
    engagementId,
    vendorGid,
    vendorApplicationId,
    businessContext,
    apiPeople,
    isLoadingPeople,
    vendorDocuments,
    isLoadingVendorDocuments,
    currentStep,
    setCurrentStep,
    navigate,
    goBack,
}: TanFormBodyProps) => {
    const dispatch = useAppDispatch();
    const [documents, setDocuments] = useState<Record<TanDocumentKey, TanDocument | null>>({});
    const [uploadingKey, setUploadingKey] = useState<TanDocumentKey | null>(null);
    const [localPeople, setLocalPeople] = useState<{ label: string; value: string; peopleId: string }[]>([]);
    const [isAddPersonOpen, setIsAddPersonOpen] = useState(false);
    const [isSavingPerson, setIsSavingPerson] = useState(false);
    const [authorizedPersonId, setAuthorizedPersonId] = useState('');
    const [docFields, setDocFields] = useState<TanDocField[]>([]);
    const [isLoadingDocFields, setIsLoadingDocFields] = useState(false);
    const [isReviewConfirmed, setIsReviewConfirmed] = useState(false);

    const allPersonOptions = [...apiPeople, ...localPeople];

    // Resolves authorizedPersonId for a resumed draft — those only ever saved the display name
    // (authorizedPersonId didn't exist yet), so it's looked up from the now-loaded people list.
    useEffect(() => {
        if (authorizedPersonId || !values.authorizedPerson) return;
        const match = allPersonOptions.find((p) => p.value === values.authorizedPerson);
        if (match?.peopleId) setAuthorizedPersonId(match.peopleId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values.authorizedPerson, apiPeople]);

    const isDocumentStep = currentStep === 1;
    const isReviewStep = currentStep === 2;

    // TAN Registration's Required Documents list (PAN Card + Aadhaar Card) is resolved from the
    // vendor's KYC Status API for the selected authorized person, not a fixed entity-type matrix.
    // Director PAN and Aadhaar are not mandatory (per the doc), regardless of what the vendor's own
    // `mandatory` flag says.
    useEffect(() => {
        if (!isDocumentStep) return;
        if (!authorizedPersonId) {

            return;
        }
        setIsLoadingDocFields(true);
        getPeopleKycDocumentsApi(userId, role, authorizedPersonId).then((rows) => {
            console.log('[TAN] KYC documents response', { authorizedPersonId, rows });
            setDocFields(
                rows.map((d) => ({
                    key: String(d.document_Nid),
                    label: d.doc_name,
                    required: false,
                    documentNid: d.document_Nid,
                }))
            );
            setIsLoadingDocFields(false);
        });
    }, [isDocumentStep, authorizedPersonId, userId, role]);

    const businessDocuments = getTanRequiredBusinessDocuments(vendorDocuments, businessContext.entityType);
    const businessDocFields: TanDocField[] = businessDocuments.map((doc) => ({
        key: String(doc.document_Nid),
        label: doc.doc_name,
        required: true,
        documentNid: doc.document_Nid,
    }));
    const allDocFields = [...docFields, ...businessDocFields];
    const missingMandatoryDocs = businessDocFields.filter((field) => !documents[field.key]?.fileUrl);

    const { isSubmitting, handleNext, handleSubmit } = useTanFormActions({
        values,
        allPeople: allPersonOptions,
        validateForm,
        setTouched,
        setErrors,
        userId,
        role,
        selectedService,
        applicationRowId,
        authorizedPersonId,
        businessContext,
        currentStep,
        setCurrentStep,
        navigate,
    });

    const handleSelectPerson = (name: string) => {
        setFieldValue('authorizedPerson', name);
        setAuthorizedPersonId(allPersonOptions.find((p) => p.value === name)?.peopleId ?? '');
    };

    const handleSavePerson = async (director: VendorDirector) => {
        setIsSavingPerson(true);
        // Never embeds the vendor's own salutation — values.salutation (set separately below) is
        // the only salutation source, same convention as personFullName in apis/index.ts.
        const fullName = [director.first_name, director.last_name].filter(Boolean).join(' ');

        let peopleId = '';
        if (vendorGid && vendorApplicationId) {
            const result = await addVendorDirectorApi(userId, role, {
                ...director,
                gid: vendorGid,
                application_id: vendorApplicationId,
            });
            if (result) {
                dispatch(showToast({ description: result.message, variant: 'success' }));
                peopleId = result.peopleId ?? '';
            } else {
                dispatch(showToast({ description: 'Failed to add director. Please try again.', variant: 'error' }));
                setIsSavingPerson(false);
                return;
            }
        }

        setLocalPeople((prev) => [...prev, { label: fullName, value: fullName, peopleId }]);
        setFieldValue('authorizedPerson', fullName);
        setAuthorizedPersonId(peopleId);
        if (director.salutation) setFieldValue('salutation', director.salutation);
        setIsAddPersonOpen(false);
        setIsSavingPerson(false);
    };

    // Uploads straight to the vendor via the shared Service Document endpoint (same one Trademark
    // Objection's own Documents step uses) — no more local-only base64 storage. The slot is cleared
    // on failure rather than left showing a filename for a document the vendor never actually got.
    const handleFileSelect = (key: TanDocumentKey, file: File) => {
        if (!applicationRowId) return;
        setUploadingKey(key);
        const reader = new FileReader();
        reader.onload = async () => {
            const base64 = (reader.result as string).split(',')[1] ?? '';
            const docField = allDocFields.find((d) => d.key === key);
            const result = await uploadVendorServiceDocumentApi(
                userId,
                role,
                selectedService.accessKey,
                applicationRowId,
                docField?.documentNid ?? key,
                docField?.label ?? String(key),
                base64,
                file.name,
                'kyc'
            );
            if (!result?.fileUrl) {
                dispatch(showToast({ description: 'Unable to upload this document. Please try again.', variant: 'error' }));
                setUploadingKey(null);
                return;
            }
            setDocuments((prev) => ({
                ...prev,
                [key]: { fileName: file.name, fileBase64: base64, docType: key, fileUrl: result.fileUrl },
            }));
            setUploadingKey(null);
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveDocument = (key: TanDocumentKey) => {
        setDocuments((prev) => ({ ...prev, [key]: null }));
    };

    const handleContinue = () => {
        if (isDocumentStep && missingMandatoryDocs.length > 0) {
            dispatch(
                showToast({
                    description: `Please upload: ${missingMandatoryDocs.map((field) => field.label).join(', ')}`,
                    variant: 'error',
                })
            );
            return;
        }
        handleNext();
    };

    return (
        <>
            {isReviewStep ? (
                <ReviewStep
                    values={values}
                    businessContext={businessContext}
                    isConfirmed={isReviewConfirmed}
                    onConfirmChange={setIsReviewConfirmed}
                    onEdit={() => setCurrentStep(0)}
                    onBack={() => setCurrentStep(currentStep - 1)}
                    onSubmit={handleSubmit}
                    isSubmitting={isSubmitting}
                />
            ) : (
                <div className="flex flex-col lg:flex-row gap-5 items-start">
                    {/* LEFT: Form card */}
                    <Flex vertical gap={20} className="flex-1 min-w-0">
                        <Flex vertical gap={16} style={CARD_STYLE}>
                            {currentStep === 0 && (
                                <ApplicantDetailsStep
                                    personOptions={allPersonOptions}
                                    isLoadingPeople={isLoadingPeople}
                                    onSelectPerson={handleSelectPerson}
                                    onAddPerson={() => setIsAddPersonOpen(true)}
                                />
                            )}
                            {isDocumentStep && (
                                <ContactDetailsStep
                                    docFields={allDocFields}
                                    isLoadingDocFields={isLoadingDocFields || isLoadingVendorDocuments}
                                    documents={documents}
                                    uploadingKey={uploadingKey}
                                    onFileSelect={handleFileSelect}
                                    onRemove={handleRemoveDocument}
                                />
                            )}
                        </Flex>

                        <Flex justify="space-between" gap={12}>
                            <Button
                                danger
                                size="large"
                                className="!min-w-[120px]"
                                onClick={currentStep === 0 ? goBack : () => setCurrentStep(currentStep - 1)}
                            >
                                Back
                            </Button>
                            <Button type="primary" danger size="large" className="!min-w-[120px]" onClick={handleContinue}>
                                Continue
                            </Button>
                        </Flex>
                    </Flex>

                    {/* RIGHT: Relationship Manager — same sidebar every other GovernmentServicesV2
                        form shows during its data-entry steps; the full application summary now
                        lives in the dedicated Review step instead. */}
                    <aside className="w-full lg:w-[360px] shrink-0">
                        <RelationshipManagerCard engagementId={engagementId} />
                    </aside>
                </div>
            )}

            <AddVendorDirectorModal
                isOpen={isAddPersonOpen}
                isSaving={isSavingPerson}
                relationshipOptions={RELATIONSHIP_OPTIONS}
                userId={userId}
                role={role}
                onCancel={() => setIsAddPersonOpen(false)}
                onSave={handleSavePerson}
            />
        </>
    );
};

export default TanFormBody;
