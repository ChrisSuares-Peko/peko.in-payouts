import { useEffect, useState } from 'react';

import { Button, Flex } from 'antd';
import dayjs from 'dayjs';
import { useFormikContext } from 'formik';

import DscDocumentRows from './DscDocumentRows';
import DscPersonCard from './DscPersonCard';
import DscPreviewPanel from './DscPreviewPanel';
import DscReviewStep from './DscReviewStep';
import DscShippingFields from './DscShippingFields';
import { VendorDirector } from '../../apis';
import { DscApplicationData } from '../../hooks/useDscApplicationData';
import useDscFormActions from '../../hooks/useDscFormActions';
import useDscPersonDocuments from '../../hooks/useDscPersonDocuments';
import { DscIndividualValues } from '../../types/dsc';
import { EMPTY_PERSON, FORM_STEP, REVIEW_STEP, isFilingTypeVisible, personFromDirector } from '../../utils/dscForm';
import { directorOptionValue, relationshipOptionsForEntityType } from '../../utils/vendorDirector';
import RelationshipManagerCard from '../RelationshipManagerCard';
import AddVendorDirectorModal from '../vendorDirector/AddVendorDirectorModal';

const CARD_STYLE = { border: '1px solid #F0F0F0', backgroundColor: '#FFFFFF', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' };
const FALLBACK_RELATIONSHIPS = relationshipOptionsForEntityType('Proprietorship');

const DscIndividualFormBody = ({ data }: { data: DscApplicationData<DscIndividualValues> }) => {
    const { values, setFieldValue } = useFormikContext<DscIndividualValues>();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const { currentStep, setCurrentStep, people } = data;
    const entityRelationships = relationshipOptionsForEntityType(data.business?.constitution ?? '');

    // Doc §7.1: the applicant is the person whose PAN was given before payment — never picked.
    useEffect(() => {
        const index = people.directors.findIndex((d) => (d.pan ?? '').toUpperCase() === data.profilePan && data.profilePan);
        const person = index >= 0 ? personFromDirector(people.directors[index], directorOptionValue(people.directors[index], index)) : EMPTY_PERSON;
        setFieldValue('person', person);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [people.directors, data.profilePan]);

    const path = data.identityPath;
    const showFilingType = isFilingTypeVisible(path, values.filingType);
    const personDocs = useDscPersonDocuments({ userId: data.userId, role: data.role, applicationRowId: data.applicationRowId, peopleId: values.person.peopleId, path });
    const actions = useDscFormActions<DscIndividualValues>({
        userId: data.userId,
        role: data.role,
        accessKey: data.selectedService?.accessKey,
        applicationRowId: data.applicationRowId,
        formKey: 'dscIndividualForm',
        setCurrentStep,
        person: values.person,
        identityPath: path,
        checkDocuments: personDocs.checkUploaded,
        onFiled: data.markFiled,
    });

    const handleAddPerson = async (director: VendorDirector) => {
        if (!data.gid || !data.vendorApplicationId) return;
        const saved = await people.addDirector(director, data.gid, data.vendorApplicationId);
        if (saved) setIsAddOpen(false);
    };

    const refresh = async () => {
        await data.reloadBusiness();
        await personDocs.reload();
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1 min-w-0 flex flex-col gap-5">
                {currentStep === REVIEW_STEP ? (
                    <DscReviewStep
                        summary={<DscPreviewPanel values={values} identityPath={path} showFilingType={showFilingType} applicationDate={dayjs().format('DD-MM-YYYY')} />}
                        isConfirmed={actions.isReviewConfirmed}
                        onConfirmChange={actions.setIsReviewConfirmed}
                        onBack={() => setCurrentStep(FORM_STEP)}
                        onSubmit={actions.handleSubmit}
                        isSubmitting={actions.isSubmitting}
                    />
                ) : (
                    <>
                        <Flex vertical gap={20} className="p-6" style={CARD_STYLE}>
                            <DscPersonCard person={values.person} pan={data.profilePan} path={path} isLoading={people.isLoadingDirectors} onAddPerson={() => setIsAddOpen(true)} onRefresh={refresh} />
                            <DscShippingFields
                                countryOptions={data.countryOptions}
                                showFilingType={showFilingType}
                                showAadhaar={path === 'indian'}
                                isLookingUpPincode={actions.isLookingUpPincode}
                                onPincodeChange={actions.handlePincodeChange}
                            />
                            <DscDocumentRows
                                title="Identity Documents"
                                rows={personDocs.rows}
                                isLoading={personDocs.isLoading}
                                unavailable={personDocs.unavailable}
                            />
                        </Flex>
                        <Flex justify="flex-end">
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
                relationshipOptions={entityRelationships.length ? entityRelationships : FALLBACK_RELATIONSHIPS}
                userId={data.userId}
                role={data.role}
                onCancel={() => setIsAddOpen(false)}
                onSave={handleAddPerson}
            />
        </div>
    );
};

export default DscIndividualFormBody;
