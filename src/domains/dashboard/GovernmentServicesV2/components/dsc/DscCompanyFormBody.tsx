import { useEffect, useState } from 'react';

import { Button, Flex, Typography } from 'antd';
import dayjs from 'dayjs';
import { useFormikContext } from 'formik';

import DscCompanyFields from './DscCompanyFields';
import DscCompanyPreviewPanel from './DscCompanyPreviewPanel';
import DscDocumentRows from './DscDocumentRows';
import DscReviewStep from './DscReviewStep';
import DscShippingFields from './DscShippingFields';
import { VendorDirector } from '../../apis';
import { DscApplicationData } from '../../hooks/useDscApplicationData';
import useDscCompanyDocuments from '../../hooks/useDscCompanyDocuments';
import useDscFormActions from '../../hooks/useDscFormActions';
import useDscPersonDocuments from '../../hooks/useDscPersonDocuments';
import { DscCompanyValues } from '../../types/dsc';
import { EMPTY_PERSON, FORM_STEP, REVIEW_STEP, businessFromDetail, missingPersonFields, personFromDirector } from '../../utils/dscForm';
import { SALUTATION_OPTIONS, directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../../utils/vendorDirector';
import RelationshipManagerCard from '../RelationshipManagerCard';
import AddVendorDirectorModal from '../vendorDirector/AddVendorDirectorModal';

const { Text } = Typography;

const CARD_STYLE = { border: '1px solid #F0F0F0', backgroundColor: '#FFFFFF', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' };

const DscCompanyFormBody = ({ data }: { data: DscApplicationData<DscCompanyValues> }) => {
    const { values, setFieldValue } = useFormikContext<DscCompanyValues>();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const { currentStep, setCurrentStep, people } = data;
    const directorOptions = people.directors.map((d, i) => ({ label: directorDisplayName(d), value: directorOptionValue(d, i) }));

    // Doc §4.1 — business name / PAN / entity type / registered address come from the business record.
    useEffect(() => {
        if (data.business) setFieldValue('business', businessFromDetail(data.business));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.business]);

    // Keeps the authorised person in step with their profile, e.g. after Refresh (doc §6.3).
    useEffect(() => {
        const index = people.directors.findIndex((d, i) => directorOptionValue(d, i) === values.authorisedPersonId);
        setFieldValue('authorisedPerson', index >= 0 ? personFromDirector(people.directors[index], values.authorisedPersonId) : EMPTY_PERSON);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [people.directors, values.authorisedPersonId]);

    const onSelectPerson = (peopleId: string) => {
        const director = people.directors.find((d, i) => directorOptionValue(d, i) === peopleId);
        setFieldValue('authorisedPersonId', peopleId);
        if (director?.salutation && SALUTATION_OPTIONS.some((option) => option.value === director.salutation)) {
            setFieldValue('salutation', director.salutation);
        }
    };

    const companyDocs = useDscCompanyDocuments({
        userId: data.userId,
        role: data.role,
        selectedService: data.selectedService,
        engagementServiceId: data.engagementServiceId,
        applicationRowId: data.applicationRowId,
        entityType: values.business.entityType,
        uploadedDocuments: data.uploadedDocuments,
        setUploadedDocuments: data.setUploadedDocuments,
    });
    // The authorised person's own KYC files (IndiaFilings: PAN, Aadhaar, photo). Company DSCs are always Indian.
    const personDocs = useDscPersonDocuments({
        userId: data.userId,
        role: data.role,
        applicationRowId: data.applicationRowId,
        peopleId: values.authorisedPerson.peopleId,
        path: 'indian',
    });
    // Both run so every missing paper is marked at once.
    const checkDocuments = () => {
        const hasCompanyDocs = companyDocs.checkUploaded();
        const hasPersonDocs = personDocs.checkUploaded();
        return hasCompanyDocs && hasPersonDocs;
    };
    const actions = useDscFormActions<DscCompanyValues>({
        userId: data.userId,
        role: data.role,
        accessKey: data.selectedService?.accessKey,
        applicationRowId: data.applicationRowId,
        formKey: 'dscCompanyForm',
        setCurrentStep,
        person: values.authorisedPerson,
        identityPath: 'indian',
        checkDocuments,
        onFiled: data.markFiled,
    });

    const handleAddPerson = async (director: VendorDirector) => {
        if (!data.gid || !data.vendorApplicationId) return;
        const saved = await people.addDirector(director, data.gid, data.vendorApplicationId);
        if (!saved) return;
        setIsAddOpen(false);
        if (saved.peopleId) onSelectPerson(saved.peopleId);
    };

    const refresh = async () => {
        await data.reloadBusiness();
        await Promise.all([companyDocs.reload(), personDocs.reload()]);
    };

    const documentRows = companyDocs.vendorDocuments.map((doc) => {
        const groupKey = companyDocs.groupKeyOf(doc);
        const nid = String(doc.document_Nid);
        return {
            key: nid,
            label: doc.doc_name,
            isRequired: Boolean(groupKey),
            fileName: data.uploadedDocuments[nid]?.fileName,
            isUploading: companyDocs.uploading[nid],
            error: groupKey ? companyDocs.errors[groupKey] : undefined,
            onFileSelect: (file: File) => companyDocs.handleUpload(doc, file),
        };
    });

    return (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1 min-w-0 flex flex-col gap-5">
                {currentStep === REVIEW_STEP ? (
                    <DscReviewStep
                        summary={<DscCompanyPreviewPanel values={values} applicationDate={dayjs().format('DD-MM-YYYY')} />}
                        isConfirmed={actions.isReviewConfirmed}
                        onConfirmChange={actions.setIsReviewConfirmed}
                        onBack={() => setCurrentStep(FORM_STEP)}
                        onSubmit={actions.handleSubmit}
                        isSubmitting={actions.isSubmitting}
                    />
                ) : (
                    <>
                        <Flex vertical gap={20} className="p-6" style={CARD_STYLE}>
                            <DscCompanyFields
                                directorOptions={directorOptions}
                                isLoadingDirectors={people.isLoadingDirectors}
                                onSelectPerson={onSelectPerson}
                                onAddPerson={() => setIsAddOpen(true)}
                            />
                            {values.authorisedPerson.peopleId && missingPersonFields(values.authorisedPerson).length > 0 && (
                                <Text type="danger" className="!text-[13px]">
                                    Missing on the authorised person&apos;s profile: {missingPersonFields(values.authorisedPerson).join(', ')}. Ask your
                                    relationship manager to update it, then refresh.
                                </Text>
                            )}
                            <DscShippingFields
                                countryOptions={data.countryOptions}
                                showFilingType={false}
                                isLookingUpPincode={actions.isLookingUpPincode}
                                onPincodeChange={actions.handlePincodeChange}
                            />
                            {values.authorisedPerson.peopleId && (
                                <DscDocumentRows
                                    title="Authorised Person Documents"
                                    rows={personDocs.rows}
                                    isLoading={personDocs.isLoading}
                                    unavailable={personDocs.unavailable}
                                />
                            )}
                            <DscDocumentRows
                                title="Company Documents"
                                rows={documentRows}
                                isLoading={companyDocs.isLoading}
                                unavailable={[]}
                            />
                        </Flex>
                        <Flex justify="space-between">
                            <Button size="large" onClick={refresh}>
                                Refresh
                            </Button>
                            <Button type="primary" danger size="large" className="!min-w-[140px]" loading={actions.isSaving} onClick={actions.handleContinue}>
                                Continue
                            </Button>
                        </Flex>
                    </>
                )}
            </div>

            <aside className="w-full lg:w-[400px] shrink-0 flex flex-col gap-6">
                <RelationshipManagerCard engagementId={data.engagementId} />
            </aside>

            <AddVendorDirectorModal
                isOpen={isAddOpen}
                isSaving={people.isSavingDirector}
                relationshipOptions={relationshipOptionsForEntityType(values.business.entityType)}
                userId={data.userId}
                role={data.role}
                onCancel={() => setIsAddOpen(false)}
                onSave={handleAddPerson}
            />
        </div>
    );
};

export default DscCompanyFormBody;
