import { Button, Flex, Typography } from 'antd';
import { useFormikContext } from 'formik';

import StartupIndiaDocuments from './StartupIndiaDocuments';
import StartupIndiaForm1Step from './StartupIndiaForm1Step';
import StartupIndiaForm2Step from './StartupIndiaForm2Step';
import StartupIndiaPeopleDocuments from './StartupIndiaPeopleDocuments';
import StartupIndiaReviewStep from './StartupIndiaReviewStep';
import { StartupIndiaApplicationData } from '../../hooks/useStartupIndiaApplicationData';
import useStartupIndiaFormActions from '../../hooks/useStartupIndiaFormActions';
import useStartupIndiaGenerate from '../../hooks/useStartupIndiaGenerate';
import useStartupIndiaPeopleDocuments from '../../hooks/useStartupIndiaPeopleDocuments';
import { StartupIndiaFormValues } from '../../types/startupIndia';
import { FORM_1_STEP, REVIEW_STEP } from '../../utils/startupIndiaForm';
import { directorDisplayName, directorOptionValue, relationshipOptionsForEntityType } from '../../utils/vendorDirector';
import RelationshipManagerCard from '../RelationshipManagerCard';
import AddVendorDirectorModal from '../vendorDirector/AddVendorDirectorModal';

const { Text } = Typography;

const CARD_STYLE = { border: '1px solid #F0F0F0', backgroundColor: '#FFFFFF', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' };

const StartupIndiaFormBody = ({ data }: { data: StartupIndiaApplicationData }) => {
    const { values } = useFormikContext<StartupIndiaFormValues>();
    const peopleDocuments = useStartupIndiaPeopleDocuments(data);
    const actions = useStartupIndiaFormActions(data, peopleDocuments);
    const generate = useStartupIndiaGenerate(data, actions.handleContinue);
    const { currentStep, setCurrentStep } = data;
    const directorOptions = data.directors.map((d, i) => ({ label: directorDisplayName(d), value: directorOptionValue(d, i) }));
    // IndiaFilings can't delete a document: this frees the field for a replacement upload.
    const removeDocument = (nid: string) =>
        data.setUploadedDocuments((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== nid)));

    return (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1 min-w-0 flex flex-col gap-5">
                {currentStep === REVIEW_STEP ? (
                    <StartupIndiaReviewStep
                        values={values}
                        businessName={data.businessName}
                        vendorDocuments={data.vendorDocuments}
                        uploadedDocuments={data.uploadedDocuments}
                        peopleDocuments={peopleDocuments.people}
                        isLoadingDocuments={data.isLoadingDocuments || peopleDocuments.isLoading}
                        isConfirmed={actions.isReviewConfirmed}
                        isSubmitting={actions.isSubmitting}
                        onConfirmChange={actions.setIsReviewConfirmed}
                        onEdit={setCurrentStep}
                        onBack={() => setCurrentStep(currentStep - 1)}
                        onSubmit={actions.handleSubmit}
                    />
                ) : (
                    <>
                        <Flex vertical gap={20} className="p-6" style={CARD_STYLE}>
                            {currentStep === FORM_1_STEP ? (
                                <StartupIndiaForm1Step
                                    businesses={data.businesses}
                                    isLoadingBusinesses={data.isLoadingBusinesses}
                                    directorOptions={directorOptions}
                                    isLoadingDirectors={data.isLoadingDirectors}
                                    onSelectBusiness={actions.onSelectBusiness}
                                    onSelectDirector={actions.onSelectDirector}
                                    onAddDirector={() => actions.setIsDirectorModalOpen(true)}
                                    isGenerating={generate.isGenerating}
                                />
                            ) : (
                                <>
                                    <StartupIndiaForm2Step isDrafted={generate.isDrafted} />
                                    <StartupIndiaDocuments
                                        entityType={values.entityType}
                                        vendorDocuments={data.vendorDocuments}
                                        isLoadingDocuments={data.isLoadingDocuments}
                                        uploadedDocuments={data.uploadedDocuments}
                                        uploadingDocNids={actions.uploadingDocNids}
                                        documentErrors={actions.documentErrors}
                                        onFileSelect={actions.handleFileSelect}
                                        onRemove={removeDocument}
                                    />
                                    <StartupIndiaPeopleDocuments peopleDocuments={peopleDocuments} />
                                </>
                            )}
                        </Flex>

                        <Flex justify="space-between" gap={12}>
                            <Button
                                danger
                                size="large"
                                className="!min-w-[140px]"
                                onClick={() => setCurrentStep(currentStep - 1)}
                                disabled={currentStep === FORM_1_STEP}
                            >
                                Back
                            </Button>
                            <Flex gap={12} wrap="wrap" justify="flex-end">
                                {currentStep === FORM_1_STEP && generate.canRegenerate && (
                                    <Button danger size="large" disabled={generate.isGenerating} onClick={generate.regenerate}>
                                        Regenerate Form 2 ({generate.regenerationsLeft} left)
                                    </Button>
                                )}
                                <Button
                                    type="primary"
                                    danger
                                    size="large"
                                    className="!min-w-[140px]"
                                    loading={generate.isGenerating}
                                    onClick={currentStep === FORM_1_STEP ? generate.continueFromForm1 : actions.handleContinue}
                                >
                                    {generate.isGenerating ? 'Drafting your startup profile…' : 'Continue'}
                                </Button>
                            </Flex>
                        </Flex>
                        {currentStep === FORM_1_STEP && generate.isRegenerateLimitReached && (
                            <Text className="!text-[13px] !text-[#64748b] text-right">
                                Regeneration limit reached — you can still edit Form 2 directly.
                            </Text>
                        )}
                    </>
                )}
            </div>

            <aside className="w-full lg:w-[400px] shrink-0 flex flex-col gap-6">
                <RelationshipManagerCard engagementId={data.engagementId} />
            </aside>

            <AddVendorDirectorModal
                isOpen={actions.isDirectorModalOpen}
                isSaving={data.isSavingDirector}
                relationshipOptions={relationshipOptionsForEntityType(values.entityType)}
                userId={data.userId}
                role={data.role}
                onCancel={() => actions.setIsDirectorModalOpen(false)}
                onSave={actions.handleSaveDirector}
            />
        </div>
    );
};

export default StartupIndiaFormBody;
