import { Button, Flex } from 'antd';
import { useFormikContext } from 'formik';

import VirtualOfficeDocuments from './VirtualOfficeDocuments';
import VirtualOfficeFormStep from './VirtualOfficeFormStep';
import VirtualOfficeReviewStep from './VirtualOfficeReviewStep';
import usePeopleKycDocuments from '../../hooks/usePeopleKycDocuments';
import { VirtualOfficeApplicationData } from '../../hooks/useVirtualOfficeApplicationData';
import useVirtualOfficeFormActions from '../../hooks/useVirtualOfficeFormActions';
import useVirtualOfficePeople from '../../hooks/useVirtualOfficePeople';
import { VirtualOfficeFormValues } from '../../types/virtualOffice';
import { directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../../utils/vendorDirector';
import { FORM_STEP, REVIEW_STEP, isWitnessRole, requiredPartnerDocuments } from '../../utils/virtualOfficeForm';
import PeopleKycDocumentsSection from '../peopleKyc/PeopleKycDocumentsSection';
import RelationshipManagerCard from '../RelationshipManagerCard';
import AddVendorDirectorModal from '../vendorDirector/AddVendorDirectorModal';

const CARD_STYLE = { border: '1px solid #F0F0F0', backgroundColor: '#FFFFFF', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' };

const VirtualOfficeFormBody = ({ data }: { data: VirtualOfficeApplicationData }) => {
    const { values } = useFormikContext<VirtualOfficeFormValues>();
    // Doc §9 partner KYC; witnesses aren't partners.
    const peopleDocuments = usePeopleKycDocuments({
        userId: data.userId,
        role: data.role,
        applicationRowId: data.applicationRowId,
        directors: data.directors,
        isEnabled: true,
        isKycPerson: (director) => !isWitnessRole(director.relationship),
        requiredDocuments: requiredPartnerDocuments,
    });
    const people = useVirtualOfficePeople(data);
    const actions = useVirtualOfficeFormActions(data, peopleDocuments);
    const { currentStep, setCurrentStep } = data;
    const directorOptions = data.directors.map((d, i) => ({ label: directorDisplayName(d), value: directorOptionValue(d, i) }));

    return (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1 min-w-0 flex flex-col gap-5">
                {currentStep === REVIEW_STEP ? (
                    <VirtualOfficeReviewStep
                        values={values}
                        businessName={data.businessName}
                        directors={data.directors}
                        vendorDocuments={data.vendorDocuments}
                        uploadedDocuments={data.uploadedDocuments}
                        peopleDocuments={peopleDocuments.people}
                        isLoadingDocuments={data.isLoadingDocuments || peopleDocuments.isLoading}
                        isConfirmed={actions.isReviewConfirmed}
                        isSubmitting={actions.isSubmitting}
                        onConfirmChange={actions.setIsReviewConfirmed}
                        onEdit={setCurrentStep}
                        onBack={() => setCurrentStep(FORM_STEP)}
                        onSubmit={actions.handleSubmit}
                    />
                ) : (
                    <>
                        <Flex vertical gap={20} className="p-6" style={CARD_STYLE}>
                            <VirtualOfficeFormStep
                                businesses={data.businesses}
                                isLoadingBusinesses={data.isLoadingBusinesses}
                                hasBusiness={Boolean(values.businessApplicationId)}
                                directorOptions={directorOptions}
                                isLoadingDirectors={data.isLoadingDirectors}
                                planState={data.planState}
                                onSelectBusiness={people.onSelectBusiness}
                                onSelectPerson={people.onSelectPerson}
                                onAddDirector={people.setModalSlot}
                            />
                            <VirtualOfficeDocuments
                                entityType={values.entityType}
                                vendorDocuments={data.vendorDocuments}
                                isLoadingDocuments={data.isLoadingDocuments}
                                uploadedDocuments={data.uploadedDocuments}
                                uploadingDocNids={actions.uploadingDocNids}
                                documentErrors={actions.documentErrors}
                                onFileSelect={actions.handleFileSelect}
                            />
                            <PeopleKycDocumentsSection peopleDocuments={peopleDocuments} title="Partner KYC" />
                        </Flex>

                        <Flex justify="flex-end">
                            <Button type="primary" danger size="large" className="!min-w-[140px]" onClick={actions.handleContinue}>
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
                isOpen={people.modalSlot !== null}
                isSaving={data.isSavingDirector}
                relationshipOptions={relationshipOptionsForEntityType(values.entityType)}
                userId={data.userId}
                role={data.role}
                onCancel={() => people.setModalSlot(null)}
                onSave={people.handleSaveDirector}
            />
        </div>
    );
};

export default VirtualOfficeFormBody;
