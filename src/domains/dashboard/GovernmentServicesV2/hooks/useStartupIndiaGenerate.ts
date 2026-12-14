import { useEffect, useState } from 'react';

import { Modal } from 'antd';
import { useFormikContext } from 'formik';

import { StartupIndiaApplicationData } from './useStartupIndiaApplicationData';
import { submitGovernmentServiceApplicationApi } from '../apis';
import { generateStartupIndiaProfileApi } from '../apis/startupIndia';
import { StartupIndiaFormValues } from '../types/startupIndia';
import { FORM_2_STEP } from '../utils/startupIndiaForm';

const NARRATIVE_FIELDS: (keyof StartupIndiaFormValues)[] = ['whoWeAre', 'problemStatement', 'solution', 'uniqueness', 'revenueGrowth'];

// First draft + 2 regenerations per application; the count is saved with the draft so a reload
// doesn't reset it. The real cost guard is the per-user limit on the BE route.
export const MAX_FORM_2_DRAFTS = 3;

// Doc §7 Generate, folded into Form 1's Continue: drafts Form 2 only while all five narratives are
// empty. Regenerate is the explicit, confirmed way to replace them.
export default function useStartupIndiaGenerate(data: StartupIndiaApplicationData, onContinue: () => Promise<void>) {
    const { values, setValues, validateForm } = useFormikContext<StartupIndiaFormValues>();
    const [isGenerating, setIsGenerating] = useState(false);
    const [isDrafted, setIsDrafted] = useState(false);
    const [draftCount, setDraftCount] = useState(data.savedDraftCount);

    useEffect(() => {
        setDraftCount(data.savedDraftCount);
    }, [data.savedDraftCount]);

    const hasNarrative = NARRATIVE_FIELDS.some((field) => String(values[field] ?? '').trim());
    const regenerationsLeft = Math.max(MAX_FORM_2_DRAFTS - draftCount, 0);

    const draftForm2 = async (): Promise<boolean> => {
        setIsGenerating(true);
        const narratives = await generateStartupIndiaProfileApi(data.userId, data.role, {
            businessName: data.businessName,
            industry: values.industry,
            sector: values.sector,
            categories: values.categories,
            website: values.websiteLink,
            about: values.aboutCompany,
        });
        setIsGenerating(false);
        // Failures are already toasted by the API client.
        if (!narratives) return false;

        const nextCount = draftCount + 1;
        const nextValues = { ...values, ...narratives };
        await setValues(nextValues, false);
        if (data.selectedService?.accessKey && data.applicationRowId) {
            await submitGovernmentServiceApplicationApi({
                userId: data.userId,
                userType: data.role,
                accessKey: data.selectedService.accessKey,
                applicationId: data.applicationRowId,
                formData: { startupIndiaForm: nextValues, currentStep: FORM_2_STEP, startupIndiaDrafts: nextCount },
            });
        }
        setDraftCount(nextCount);
        setIsDrafted(true);
        data.setCurrentStep(FORM_2_STEP);
        return true;
    };

    const continueFromForm1 = async () => {
        const errors = await validateForm();
        if (hasNarrative || regenerationsLeft === 0 || Object.keys(errors).length > 0) {
            await onContinue();
            return;
        }
        // A failed draft still moves on; the user types Form 2 instead.
        if (!(await draftForm2())) await onContinue();
    };

    const regenerate = async () => {
        // Invalid Form 1 goes through the normal Continue checks, which show the field errors.
        if (Object.keys(await validateForm()).length > 0) {
            await onContinue();
            return;
        }
        Modal.confirm({
            title: 'Regenerate Form 2?',
            content: 'This will replace your current Form 2 answers.',
            okText: 'Regenerate',
            cancelText: 'Cancel',
            okButtonProps: { danger: true },
            onOk: draftForm2,
        });
    };

    return {
        isGenerating,
        isDrafted,
        continueFromForm1,
        regenerate,
        canRegenerate: hasNarrative && regenerationsLeft > 0,
        isRegenerateLimitReached: hasNarrative && draftCount > 0 && regenerationsLeft === 0,
        regenerationsLeft,
    };
}
