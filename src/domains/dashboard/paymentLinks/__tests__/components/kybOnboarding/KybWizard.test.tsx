import { useState } from 'react';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import KybWizard from '../../../components/kybOnboarding/KybWizard';
import type {
    KybBusinessTypeOption,
    KybFieldValues,
    KybFormStep,
    KybStatus,
    KybStepKey,
} from '../../../types/kybTypes';
import {
    CERTIFICATE_OF_INCORPORATION,
    COMPANY_PAN,
    COMPLETE_DETAILS,
    EMPTY_DETAILS,
    KYB_FORM,
    SIGNATORY_AUTHORITY,
    kybOf,
    statusOf,
    uploadedOf,
} from '../../fixtures/kyb';

const edits = vi.hoisted(() => ({ current: {} as Record<string, string> }));

vi.mock('../../../components/kybOnboarding/KybFieldsStep', () => ({
    default: ({
        step,
        initialValues,
        onBack,
        onSubmit,
    }: {
        step: KybFormStep;
        initialValues: KybFieldValues;
        onBack: (values: KybFieldValues) => void;
        onSubmit: (values: KybFieldValues) => void;
    }) => (
        <div>
            <span>{`step:${step.key}`}</span>
            <span>{`values:${JSON.stringify(initialValues)}`}</span>
            <button type="button" onClick={() => onBack({ ...initialValues, ...edits.current })}>
                Back
            </button>
            <button type="button" onClick={() => onSubmit({ ...initialValues, ...edits.current })}>
                Continue
            </button>
        </div>
    ),
}));
vi.mock('../../../components/kybOnboarding/KybDocumentsStep', () => ({
    default: ({
        businessType,
        initialValues,
        acceptedFormats,
        onBack,
    }: {
        businessType: KybBusinessTypeOption;
        initialValues: KybFieldValues;
        acceptedFormats: string[];
        onBack: (values: KybFieldValues) => void;
    }) => (
        <div>
            <span>{`documents:${businessType.value}:${acceptedFormats.join(',')}`}</span>
            <span>{`values:${JSON.stringify(initialValues)}`}</span>
            <button type="button" onClick={() => onBack({ ...initialValues, ...edits.current })}>
                Back
            </button>
        </div>
    ),
}));
vi.mock('@components/molecular/modals/ConfirmationModal', async () => ({
    default: (await import('../../fixtures/kybStubs')).ConfirmationModalStub,
}));

const savingInto = (initial: KybStatus) => {
    let latest = initial;
    return vi.fn(async (step: KybStepKey, values: KybFieldValues) => {
        latest = {
            ...latest,
            businessType: step === 'basicInformation' ? values.businessType : latest.businessType,
            details: { ...latest.details, [step]: values },
        };
        return latest;
    });
};

const Harness = ({
    initial,
    saveStep,
    onExit,
}: {
    initial: KybStatus;
    saveStep: Mock;
    onExit: () => void;
}) => {
    const [status, setStatus] = useState(initial);
    const kyb = kybOf({
        saveStep: async (step, values) => {
            const next = await saveStep(step, values);
            if (next) setStatus(next);
            return next;
        },
    });
    return <KybWizard status={status} form={KYB_FORM} kyb={kyb} onExit={onExit} />;
};

const renderWizard = (initial: KybStatus, saveStep: Mock = savingInto(initial)) => {
    const onExit = vi.fn();
    render(<Harness initial={initial} saveStep={saveStep} onExit={onExit} />);
    return { saveStep, onExit };
};

const currentStepLabel = () => document.querySelector('[aria-current="step"]')?.textContent ?? null;

const valuesShown = () =>
    JSON.parse(
        (screen.getByText(/^values:/).textContent as string).replace(/^values:/, '')
    ) as KybFieldValues;

const UP_TO_ADDRESS = statusOf({
    businessType: 'PRIVATE_LIMITED',
    details: {
        ...EMPTY_DETAILS,
        basicInformation: COMPLETE_DETAILS.basicInformation,
        businessDetails: COMPLETE_DETAILS.businessDetails,
    },
});

const ALL_STEPS_SAVED = statusOf({ businessType: 'PRIVATE_LIMITED', details: COMPLETE_DETAILS });

describe('KybWizard', () => {
    beforeEach(() => {
        edits.current = {};
    });

    it('shows the title and every step, documents last', () => {
        renderWizard(statusOf());

        expect(screen.getByText('Activate Payment Collections')).toBeInTheDocument();
        expect(
            screen.getByText('Complete the steps below to start accepting payments')
        ).toBeInTheDocument();
        [
            'Basic Information',
            'Business Details',
            'Address Fields',
            'Bank Details',
            'Documents Upload',
        ].forEach(label => expect(screen.getByText(label)).toBeInTheDocument());
    });

    it('starts a new application on the first step with nothing filled in', () => {
        renderWizard(statusOf());

        expect(screen.getByText('step:basicInformation')).toBeInTheDocument();
        expect(currentStepLabel()).toBe('Basic Information');
        expect(valuesShown()).toEqual({ merchantName: '', contactNumber: '', businessType: '' });
    });

    it('resumes on the first step that still needs answers', () => {
        renderWizard(UP_TO_ADDRESS);

        expect(screen.getByText('step:address')).toBeInTheDocument();
        expect(currentStepLabel()).toBe('Address Fields');
    });

    it('resumes on the documents once every step is saved', () => {
        renderWizard(ALL_STEPS_SAVED);

        expect(screen.getByText('documents:PRIVATE_LIMITED:pdf,jpg,jpeg,png')).toBeInTheDocument();
        expect(currentStepLabel()).toBe('Documents Upload');
    });

    it('starts a rejected application from the first step so every answer can be reviewed', () => {
        renderWizard({ ...ALL_STEPS_SAVED, status: 'REJECTED' });

        expect(screen.getByText('step:basicInformation')).toBeInTheDocument();
        expect(valuesShown()).toEqual(COMPLETE_DETAILS.basicInformation);
    });

    it('starts from the first step when no entity type is on record', () => {
        renderWizard({ ...ALL_STEPS_SAVED, businessType: null });

        expect(screen.getByText('step:basicInformation')).toBeInTheDocument();
    });

    it('saves the step in the shape the server expects and moves on', async () => {
        const { saveStep } = renderWizard(
            statusOf({
                businessType: 'PRIVATE_LIMITED',
                details: { ...EMPTY_DETAILS, basicInformation: COMPLETE_DETAILS.basicInformation },
            })
        );
        edits.current = {
            businessPan: 'ABCDE1234F',
            incorporationDate: '15/04/2020',
            businessDescription: '',
        };

        fireEvent.click(screen.getByText('Continue'));

        await screen.findByText('step:address');
        expect(saveStep).toHaveBeenCalledWith('businessDetails', {
            businessPan: 'ABCDE1234F',
            incorporationDate: '2020-04-15',
        });
        expect(currentStepLabel()).toBe('Address Fields');
    });

    it('stays on the step when the save is refused', async () => {
        const saveStep = vi.fn().mockResolvedValue(false);
        renderWizard(UP_TO_ADDRESS, saveStep);
        edits.current = { city: 'Mysuru', pincode: '570001' };

        fireEvent.click(screen.getByText('Continue'));

        await waitFor(() => expect(saveStep).toHaveBeenCalledTimes(1));
        expect(screen.getByText('step:address')).toBeInTheDocument();
    });

    it('leaves the form from the first step', () => {
        const { onExit, saveStep } = renderWizard(statusOf());

        fireEvent.click(screen.getByText('Back'));

        expect(onExit).toHaveBeenCalledTimes(1);
        expect(saveStep).not.toHaveBeenCalled();
    });

    it('goes back a step without saving and keeps what was typed for later', async () => {
        const { saveStep, onExit } = renderWizard(UP_TO_ADDRESS);
        edits.current = { city: 'Mysuru' };

        fireEvent.click(screen.getByText('Back'));

        expect(screen.getByText('step:businessDetails')).toBeInTheDocument();
        expect(saveStep).not.toHaveBeenCalled();
        expect(onExit).not.toHaveBeenCalled();

        edits.current = {};
        fireEvent.click(screen.getByText('Continue'));

        await screen.findByText('step:address');
        expect(valuesShown()).toEqual({ city: 'Mysuru', pincode: '' });
    });

    it('shows the saved answers, not an older draft, once a step is saved', async () => {
        renderWizard(UP_TO_ADDRESS);
        edits.current = { city: 'Mysuru' };
        fireEvent.click(screen.getByText('Back'));
        edits.current = {};
        fireEvent.click(screen.getByText('Continue'));
        await screen.findByText('step:address');

        edits.current = { city: 'Mysore', pincode: '570001' };
        fireEvent.click(screen.getByText('Continue'));
        await screen.findByText('step:bankDetails');
        edits.current = {};
        fireEvent.click(screen.getByText('Back'));

        expect(screen.getByText('step:address')).toBeInTheDocument();
        expect(valuesShown()).toEqual({ city: 'Mysore', pincode: '570001' });
    });

    it('keeps the document details typed before going back from the documents', async () => {
        renderWizard(ALL_STEPS_SAVED);
        edits.current = { cin: 'U12345MH2024PTC123456' };

        fireEvent.click(screen.getByText('Back'));

        expect(screen.getByText('step:bankDetails')).toBeInTheDocument();

        edits.current = {};
        fireEvent.click(screen.getByText('Continue'));

        await screen.findByText(/^documents:/);
        expect(valuesShown()).toEqual({ cin: 'U12345MH2024PTC123456' });
    });

    it('fills the document details from what was saved before', () => {
        renderWizard({
            ...ALL_STEPS_SAVED,
            details: { ...COMPLETE_DETAILS, documentDetails: { cin: 'L12345MH2024PLC123456' } },
        });

        expect(valuesShown()).toEqual({ cin: 'L12345MH2024PLC123456' });
    });

    describe('changing the entity type', () => {
        const withUploads = (names: string[]) =>
            statusOf({
                ...ALL_STEPS_SAVED,
                status: 'REJECTED',
                documents: Object.fromEntries(names.map(name => [name, uploadedOf(`${name}.pdf`)])),
            });

        it.each([
            [
                [SIGNATORY_AUTHORITY.documentName, CERTIFICATE_OF_INCORPORATION.documentName],
                '1 uploaded document is not needed for Individual and will be removed.',
            ],
            [
                [CERTIFICATE_OF_INCORPORATION.documentName, COMPANY_PAN.documentName],
                '2 uploaded documents are not needed for Individual and will be removed.',
            ],
        ])(
            'asks first when uploaded documents would be removed (%#)',
            async (uploaded, description) => {
                const { saveStep } = renderWizard(withUploads(uploaded));
                edits.current = { businessType: 'INDIVIDUAL' };

                fireEvent.click(screen.getByText('Continue'));

                const dialog = screen.getByRole('dialog', { name: 'Change your entity type?' });
                expect(within(dialog).getByText(description)).toBeInTheDocument();
                expect(saveStep).not.toHaveBeenCalled();

                fireEvent.click(within(dialog).getByRole('button', { name: 'Change' }));

                await screen.findByText('step:businessDetails');
                expect(saveStep).toHaveBeenCalledWith('basicInformation', {
                    ...COMPLETE_DETAILS.basicInformation,
                    businessType: 'INDIVIDUAL',
                });
                expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            }
        );

        it('keeps the business on the step and saves nothing when the change is cancelled', () => {
            const { saveStep } = renderWizard(
                withUploads([CERTIFICATE_OF_INCORPORATION.documentName])
            );
            edits.current = { businessType: 'INDIVIDUAL' };

            fireEvent.click(screen.getByText('Continue'));
            fireEvent.click(screen.getByRole('button', { name: 'No' }));

            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(saveStep).not.toHaveBeenCalled();
            expect(screen.getByText('step:basicInformation')).toBeInTheDocument();
        });

        it('saves straight away when every uploaded document is still needed', async () => {
            const { saveStep } = renderWizard(withUploads([SIGNATORY_AUTHORITY.documentName]));
            edits.current = { businessType: 'INDIVIDUAL' };

            fireEvent.click(screen.getByText('Continue'));

            await screen.findByText('step:businessDetails');
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(saveStep).toHaveBeenCalledTimes(1);
        });
    });
});
