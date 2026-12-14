import { useState } from 'react';

import { Card, Flex, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import KybDocumentsStep from './KybDocumentsStep';
import KybFieldsStep from './KybFieldsStep';
import KybStepIndicator from './KybStepIndicator';
import type { KybOnboardingController } from '../../hooks/useKybOnboarding';
import type {
    KybApplicationDetails,
    KybFieldValues,
    KybForm,
    KybFormField,
    KybFormStep,
    KybStatus,
} from '../../types/kybTypes';
import { firstIncompleteStepIndex, stepFields, toFormValues, toPayload } from '../../utils/kyb';

interface KybWizardProps {
    status: KybStatus;
    form: KybForm;
    kyb: KybOnboardingController;
    onExit: () => void;
}

interface PendingTypeChange {
    step: KybFormStep;
    values: KybFieldValues;
    removedCount: number;
    nextLabel: string;
}

type KybDetailsKey = keyof KybApplicationDetails;

const DOCUMENTS_STEP = { key: 'documents', label: 'Documents Upload' };

const KybWizard = ({ status, form, kyb, onExit }: KybWizardProps) => {
    const { steps, businessTypes, acceptedFormats } = form;
    const { busyKey, saveStep } = kyb;
    const businessType = businessTypes.find(option => option.value === status.businessType);
    const [current, setCurrent] = useState(() => {
        if (status.status === 'REJECTED') return 0;
        const index = firstIncompleteStepIndex(steps, status.details);
        return index === steps.length && !businessType ? 0 : index;
    });
    const [drafts, setDrafts] = useState<Partial<Record<KybDetailsKey, KybFieldValues>>>({});
    const [pendingTypeChange, setPendingTypeChange] = useState<PendingTypeChange | null>(null);

    const indicatorSteps = [
        ...steps.map(step => ({ key: step.key, label: step.title })),
        DOCUMENTS_STEP,
    ];

    const valuesFor = (key: KybDetailsKey, fields: KybFormField[]) => {
        const draft = drafts[key];
        return draft
            ? Object.fromEntries(fields.map(field => [field.name, draft[field.name] ?? '']))
            : toFormValues(fields, status.details[key]);
    };

    const goBack = (key: KybDetailsKey, values: KybFieldValues) => {
        setDrafts(previous => ({ ...previous, [key]: values }));
        setCurrent(index => index - 1);
    };

    const save = async (step: KybFormStep, values: KybFieldValues) => {
        const saved = await saveStep(step.key, toPayload(stepFields(step), values));
        setPendingTypeChange(null);
        if (saved) {
            setDrafts(previous => ({ ...previous, [step.key]: undefined }));
            setCurrent(index => index + 1);
        }
    };

    const typeChangeFor = (step: KybFormStep, values: KybFieldValues): PendingTypeChange | null => {
        const next = businessTypes.find(option => option.value === values.businessType);
        if (!status.businessType || !next || next.value === status.businessType) return null;
        const removedCount = Object.keys(status.documents).filter(
            name => !next.documents.some(document => document.documentName === name)
        ).length;
        return removedCount > 0 ? { step, values, removedCount, nextLabel: next.label } : null;
    };

    const handleStepSubmit = async (step: KybFormStep, values: KybFieldValues) => {
        const typeChange = typeChangeFor(step, values);
        if (typeChange) {
            setPendingTypeChange(typeChange);
            return;
        }
        await save(step, values);
    };

    const currentStep = steps[current];
    let body = null;
    if (currentStep) {
        body = (
            <KybFieldsStep
                key={currentStep.key}
                step={currentStep}
                initialValues={valuesFor(currentStep.key, stepFields(currentStep))}
                saving={busyKey === `step:${currentStep.key}`}
                onBack={values => (current === 0 ? onExit() : goBack(currentStep.key, values))}
                onSubmit={values => handleStepSubmit(currentStep, values)}
            />
        );
    } else if (businessType) {
        body = (
            <KybDocumentsStep
                key={businessType.value}
                status={status}
                businessType={businessType}
                initialValues={valuesFor('documentDetails', businessType.documentFields)}
                acceptedFormats={acceptedFormats}
                kyb={kyb}
                onBack={values => goBack('documentDetails', values)}
            />
        );
    }

    return (
        <Flex align="center" justify="center" className="w-full px-3 py-4 sm:px-4 sm:py-6">
            <Card
                bordered={false}
                className="w-full max-w-[820px] rounded-[20px] !shadow-[0px_1.2px_12.4px_1.1px_rgba(0,0,0,0.06)]"
                styles={{ body: { padding: 'clamp(20px, 4vw, 32px) clamp(16px, 5vw, 36px)' } }}
            >
                <Flex vertical gap={20}>
                    <Flex vertical gap={2}>
                        <Typography.Title
                            level={3}
                            className="!mb-0 !text-[22px] !font-bold !leading-[1.3] !text-[#1F2A44]"
                        >
                            Activate Payment Collections
                        </Typography.Title>
                        <Typography.Text className="text-[13px] leading-[1.45] text-[#667085]">
                            Complete the steps below to start accepting payments
                        </Typography.Text>
                    </Flex>
                    <KybStepIndicator steps={indicatorSteps} current={current} />
                    {body}
                </Flex>
            </Card>
            <ConfirmationModal
                isOpen={pendingTypeChange !== null}
                title="Change your entity type?"
                description={
                    pendingTypeChange
                        ? `${pendingTypeChange.removedCount} uploaded ${
                              pendingTypeChange.removedCount === 1 ? 'document is' : 'documents are'
                          } not needed for ${pendingTypeChange.nextLabel} and will be removed.`
                        : undefined
                }
                okText="Change"
                isLoading={busyKey === 'step:basicInformation'}
                handleCancel={() => setPendingTypeChange(null)}
                handleSubmit={() => {
                    if (pendingTypeChange) {
                        save(pendingTypeChange.step, pendingTypeChange.values);
                    }
                }}
            />
        </Flex>
    );
};

export default KybWizard;
