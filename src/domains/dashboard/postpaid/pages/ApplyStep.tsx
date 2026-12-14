import { useCallback, useMemo } from 'react';

import { Button, Result, Skeleton } from 'antd';
import { Navigate, useNavigate } from 'react-router-dom';

import { fieldsForStep } from '@components/molecular/postpaidForm/formHelpers';
import { DocumentHandlers, FormValues } from '@components/molecular/postpaidForm/types';
import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import ApplyFrame from '../components/apply/ApplyFrame';
import StepDocuments from '../components/apply/StepDocuments';
import StepFields from '../components/apply/StepFields';
import StepReview from '../components/apply/StepReview';
import useApplicationDocuments from '../hooks/useApplicationDocuments';
import usePostpaidApplication from '../hooks/usePostpaidApplication';
import usePostpaidForm from '../hooks/usePostpaidForm';
import usePostpaidPrefill from '../hooks/usePostpaidPrefill';
import useSaveApplication from '../hooks/useSaveApplication';
import { ApplyStep as ApplyStepKey, PostpaidApplication } from '../types';
import {
    adjacentStep,
    applicationPath,
    applyLandingPath,
    applyStepPath,
    uploadedByType,
} from '../utils/applicationMeta';
import { withResolvedLinks } from '../utils/formLinks';
import { LANDING } from '../utils/landingData';
import { hasPrefilledField, prefilledValues } from '../utils/prefill';

const ApplyStep = ({ step }: { step: ApplyStepKey }) => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { application, setApplication, isLoading, loadFailed, refetch } =
        usePostpaidApplication();
    const { form, isLoading: isFormLoading } = usePostpaidForm();

    const definition = useMemo(() => {
        const source = application?.form ?? form;
        return source ? withResolvedLinks(source) : null;
    }, [application?.form, form]);
    const isDraft = !application || application.status === 'draft';
    const stepHasPrefill = definition
        ? fieldsForStep(definition, step).some(field => field.prefillFrom)
        : false;
    const { prefill, isLoading: isPrefillLoading } = usePostpaidPrefill(isDraft && stepHasPrefill);

    const onSaved = useCallback(
        (saved: PostpaidApplication) => setApplication(saved),
        [setApplication]
    );
    const { save, isSaving, fieldErrors, documentErrors } = useSaveApplication({ onSaved });
    const documents = useApplicationDocuments({
        applicationId: application?.id ?? null,
        onChanged: refetch,
    });

    const initialValues = useMemo(
        () => (definition ? prefilledValues(definition, prefill, application?.answers) : {}),
        [definition, prefill, application?.answers]
    );

    const goTo = (target: ApplyStepKey | null) =>
        navigate(target ? applyStepPath(target) : applyLandingPath());
    const saveAnswers = async (values: FormValues, goNext: boolean) => {
        const saved = await save(values, false);
        if (!saved) return;
        if (goNext) goTo(adjacentStep(step, 1));
        else dispatch(showToast({ variant: 'success', description: 'Draft saved.' }));
    };
    const submit = async () => {
        const saved = await save(initialValues, true);
        if (saved) navigate(applicationPath());
    };

    if (isLoading || isFormLoading || (isDraft && stepHasPrefill && isPrefillLoading)) {
        return <Skeleton active paragraph={{ rows: 8 }} />;
    }
    if (loadFailed) {
        return (
            <Result
                status="warning"
                title="We couldn’t load your application"
                extra={
                    <Button type="primary" onClick={refetch}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!isDraft) return <Navigate to={applicationPath()} replace />;
    if (!definition) {
        return (
            <Result
                title="Postpaid applications are not open yet"
                subTitle={LANDING.notOpen}
                extra={
                    <Button onClick={() => navigate(paths.dashboard.home)}>Go to dashboard</Button>
                }
            />
        );
    }

    const handlers: DocumentHandlers = {
        uploaded: uploadedByType(application),
        busy: documents.busy,
        disabled: !application,
        onUpload: documents.upload,
        onRemove: documents.remove,
    };
    const goBack = () => goTo(adjacentStep(step, -1));

    return (
        <ApplyFrame step={step} draftSavedAt={application?.draftSavedAt}>
            {(step === 'business' || step === 'signatory') && (
                <StepFields
                    definition={definition}
                    step={step}
                    initialValues={initialValues}
                    showPrefillNote={step === 'business' && hasPrefilledField(definition, prefill)}
                    documents={step === 'signatory' ? handlers : undefined}
                    isSaving={isSaving}
                    backLabel={step === 'business' ? 'Cancel' : 'Back'}
                    onBack={goBack}
                    onSave={saveAnswers}
                />
            )}
            {step === 'documents' && (
                <StepDocuments
                    definition={definition}
                    documents={handlers}
                    hasApplication={Boolean(application)}
                    isSaving={isSaving}
                    onBack={goBack}
                    onSaveDraft={() => saveAnswers(initialValues, false)}
                    onContinue={() => goTo(adjacentStep(step, 1))}
                />
            )}
            {step === 'review' && (
                <StepReview
                    definition={definition}
                    answers={initialValues}
                    uploaded={handlers.uploaded}
                    fieldErrors={fieldErrors}
                    documentErrors={documentErrors}
                    isSaving={isSaving}
                    onBack={goBack}
                    onEdit={goTo}
                    onSaveDraft={() => saveAnswers(initialValues, false)}
                    onSubmit={submit}
                />
            )}
        </ApplyFrame>
    );
};

export default ApplyStep;
