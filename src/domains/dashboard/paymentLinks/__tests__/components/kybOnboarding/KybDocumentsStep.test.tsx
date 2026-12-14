import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import KybDocumentsStep from '../../../components/kybOnboarding/KybDocumentsStep';
import type { KybOnboardingController } from '../../../hooks/useKybOnboarding';
import type {
    KybBusinessTypeOption,
    KybFieldValues,
    KybStatus,
    KybUploadedDocument,
} from '../../../types/kybTypes';
import {
    CERTIFICATE_OF_INCORPORATION,
    COMPANY_PAN,
    INDIVIDUAL,
    KYB_FORM,
    MB,
    PAN_CARD,
    PRIVATE_LIMITED,
    SIGNATORY_AUTHORITY,
    kybOf,
    statusOf,
    uploadedOf,
} from '../../fixtures/kyb';

const mocks = vi.hoisted(() => ({ dispatch: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mocks.dispatch,
}));
vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));
vi.mock('@components/molecular/modals/ConfirmationModal', async () => ({
    default: (await import('../../fixtures/kybStubs')).ConfirmationModalStub,
}));

const VALID_CIN = 'U12345MH2024PTC123456';

const ALL_PRIVATE_LIMITED = {
    [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf'),
    [CERTIFICATE_OF_INCORPORATION.documentName]: uploadedOf('coi.pdf'),
    [COMPANY_PAN.documentName]: uploadedOf('pan.pdf'),
};

const renderStep = ({
    documents = {},
    businessType = PRIVATE_LIMITED,
    initialValues = { cin: VALID_CIN },
    kyb = kybOf(),
}: {
    documents?: Record<string, KybUploadedDocument>;
    businessType?: KybBusinessTypeOption;
    initialValues?: KybFieldValues;
    kyb?: KybOnboardingController;
} = {}) => {
    const onBack = vi.fn();
    const status: KybStatus = statusOf({ businessType: businessType.value, documents });
    render(
        <KybDocumentsStep
            status={status}
            businessType={businessType}
            initialValues={initialValues}
            acceptedFormats={KYB_FORM.acceptedFormats}
            kyb={kyb}
            onBack={onBack}
        />
    );
    return { kyb, onBack };
};

const buttonWithText = (text: string) => screen.getByText(text).closest('button') as HTMLElement;
const documentBox = (documentName: string) => screen.getByTestId(`kyb-document-${documentName}`);
const fileInputOf = (documentName: string) =>
    documentBox(documentName).querySelector('input[type="file"]') as HTMLInputElement;
const fileOf = (name: string, size: number) => {
    const file = new File(['%PDF'], name, { type: 'application/pdf' });
    Object.defineProperty(file, 'size', { value: size });
    return file;
};
const settle = () =>
    act(
        () =>
            new Promise<void>(resolve => {
                setTimeout(resolve, 0);
            })
    );
const errorToast = (description: string) => ({
    type: 'api/showToast',
    payload: { variant: 'error', description },
});

describe('KybDocumentsStep', () => {
    beforeEach(() => {
        mocks.dispatch.mockReset();
    });

    it('lists the documents of the entity type with their limits', () => {
        renderStep();

        expect(documentBox(SIGNATORY_AUTHORITY.documentName)).toHaveTextContent(
            'Signed authority letter · Up to 5 MB'
        );
        expect(documentBox(CERTIFICATE_OF_INCORPORATION.documentName)).toHaveTextContent(
            'Up to 20 MB'
        );
        expect(documentBox(COMPANY_PAN.documentName)).toBeInTheDocument();
        expect(
            screen.queryByTestId(`kyb-document-${PAN_CARD.documentName}`)
        ).not.toBeInTheDocument();
    });

    it('adds up what has been uploaded against the total limit', () => {
        renderStep({
            documents: {
                [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf', 2 * MB),
                [COMPANY_PAN.documentName]: uploadedOf('pan.pdf', 1.5 * MB),
            },
        });

        expect(screen.getByText('Total documents size')).toBeInTheDocument();
        expect(screen.getByText('3.5 MB / 20 MB')).toBeInTheDocument();
    });

    it('asks a private limited company for its CIN', () => {
        renderStep({ initialValues: { cin: '' } });

        expect(screen.getByPlaceholderText('Enter CIN')).toBeInTheDocument();
        expect(screen.getByText('(e.g. U12345MH2024PTC123456)')).toBeInTheDocument();
    });

    it('asks an individual for documents only', () => {
        renderStep({ businessType: INDIVIDUAL, initialValues: {} });

        expect(screen.queryByPlaceholderText('Enter CIN')).not.toBeInTheDocument();
        expect(documentBox(PAN_CARD.documentName)).toBeInTheDocument();
    });

    it('points at each document still missing and does not offer to submit', async () => {
        const { kyb } = renderStep({
            documents: { [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf') },
        });

        expect(screen.queryByText(/^Please upload the/)).not.toBeInTheDocument();

        fireEvent.click(buttonWithText('Activate Now'));

        expect(
            await screen.findByText('Please upload the Certificate of Incorporation')
        ).toBeInTheDocument();
        expect(screen.getByText('Please upload the Company PAN')).toBeInTheDocument();
        expect(documentBox(CERTIFICATE_OF_INCORPORATION.documentName)).toHaveAttribute(
            'data-form-error',
            'true'
        );
        expect(documentBox(SIGNATORY_AUTHORITY.documentName)).not.toHaveAttribute(
            'data-form-error'
        );
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(kyb.submit).not.toHaveBeenCalled();
    });

    it('flags a CIN that does not fit and does not offer to submit', async () => {
        renderStep({ documents: ALL_PRIVATE_LIMITED, initialValues: { cin: 'U123' } });

        fireEvent.click(buttonWithText('Activate Now'));

        expect(await screen.findByText('Please enter a valid CIN')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('asks before submitting, then sends the document details in upper case', async () => {
        const { kyb } = renderStep({ documents: ALL_PRIVATE_LIMITED, initialValues: { cin: '' } });

        fireEvent.change(screen.getByPlaceholderText('Enter CIN'), {
            target: { value: VALID_CIN.toLowerCase() },
        });
        fireEvent.click(buttonWithText('Activate Now'));

        const dialog = await screen.findByRole('dialog', {
            name: 'Submit your business verification?',
        });
        expect(
            within(dialog).getByText(
                'You will not be able to change your details or documents while they are being reviewed.'
            )
        ).toBeInTheDocument();
        expect(kyb.submit).not.toHaveBeenCalled();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(kyb.submit).toHaveBeenCalledWith({ cin: VALID_CIN });
    });

    it('submits an individual with no document details', async () => {
        const { kyb } = renderStep({
            businessType: INDIVIDUAL,
            initialValues: {},
            documents: {
                [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf'),
                [PAN_CARD.documentName]: uploadedOf('pan.pdf'),
            },
        });

        fireEvent.click(buttonWithText('Activate Now'));
        fireEvent.click(
            within(await screen.findByRole('dialog')).getByRole('button', { name: 'Submit' })
        );

        await waitFor(() => expect(kyb.submit).toHaveBeenCalledWith({}));
    });

    it('does not submit when the business backs out of the confirmation', async () => {
        const { kyb } = renderStep({ documents: ALL_PRIVATE_LIMITED });

        fireEvent.click(buttonWithText('Activate Now'));
        fireEvent.click(
            within(await screen.findByRole('dialog')).getByRole('button', { name: 'No' })
        );

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(kyb.submit).not.toHaveBeenCalled();
    });

    it('holds the submission while the documents are over the total limit', async () => {
        renderStep({
            documents: {
                ...ALL_PRIVATE_LIMITED,
                [CERTIFICATE_OF_INCORPORATION.documentName]: uploadedOf('coi.pdf', 19 * MB),
                [SIGNATORY_AUTHORITY.documentName]: uploadedOf('authority.pdf', 2 * MB),
            },
        });

        expect(screen.getByText(/^21 MB \/ 20 MB$/)).toBeInTheDocument();
        expect(
            screen.getByText(
                'Your documents are over the total size limit. Replace the largest ones with smaller scans.'
            )
        ).toBeInTheDocument();

        fireEvent.click(buttonWithText('Activate Now'));
        await settle();

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('refuses a file in the wrong format without uploading it', async () => {
        const { kyb } = renderStep();

        fireEvent.change(fileInputOf(COMPANY_PAN.documentName), {
            target: { files: [new File(['x'], 'pan.docx')] },
        });

        await waitFor(() =>
            expect(mocks.dispatch).toHaveBeenCalledWith(
                errorToast('Please upload the document as a PDF, JPG or PNG file.')
            )
        );
        expect(kyb.uploadDocument).not.toHaveBeenCalled();
    });

    it('refuses a file over the document limit without uploading it', async () => {
        const { kyb } = renderStep();

        fireEvent.change(fileInputOf(COMPANY_PAN.documentName), {
            target: { files: [fileOf('pan.pdf', 5 * MB + 1)] },
        });

        await waitFor(() =>
            expect(mocks.dispatch).toHaveBeenCalledWith(
                errorToast('Company PAN must be 5 MB or smaller. Please upload a smaller file.')
            )
        );
        expect(kyb.uploadDocument).not.toHaveBeenCalled();
    });

    it('refuses a file that would take the documents over the total limit', async () => {
        const { kyb } = renderStep({
            documents: {
                [CERTIFICATE_OF_INCORPORATION.documentName]: uploadedOf('coi.pdf', 18 * MB),
            },
        });

        fireEvent.change(fileInputOf(COMPANY_PAN.documentName), {
            target: { files: [fileOf('pan.pdf', 3 * MB)] },
        });

        await waitFor(() =>
            expect(mocks.dispatch).toHaveBeenCalledWith(
                errorToast(
                    'Your documents would come to 21 MB, over the 20 MB total limit. Please remove some or use smaller files.'
                )
            )
        );
        expect(kyb.uploadDocument).not.toHaveBeenCalled();
    });

    it('uploads an accepted file against its own document', async () => {
        const { kyb } = renderStep();
        const file = fileOf('pan.pdf', 1024);

        expect(fileInputOf(COMPANY_PAN.documentName)).toHaveAttribute(
            'accept',
            '.pdf,.jpg,.jpeg,.png'
        );

        fireEvent.change(fileInputOf(COMPANY_PAN.documentName), { target: { files: [file] } });

        await waitFor(() =>
            expect(kyb.uploadDocument).toHaveBeenCalledWith(COMPANY_PAN.documentName, file)
        );
        expect(mocks.dispatch).not.toHaveBeenCalled();
    });

    it('removes a document from its own box', () => {
        const { kyb } = renderStep({ documents: ALL_PRIVATE_LIMITED });

        fireEvent.click(screen.getByRole('button', { name: 'Remove Company PAN' }));

        expect(kyb.removeDocument).toHaveBeenCalledWith(COMPANY_PAN.documentName);
    });

    it('goes back with the document details typed so far', () => {
        const { onBack, kyb } = renderStep({ initialValues: { cin: '' } });

        fireEvent.change(screen.getByPlaceholderText('Enter CIN'), {
            target: { value: 'U1234' },
        });
        fireEvent.click(buttonWithText('Back'));

        expect(onBack).toHaveBeenCalledWith({ cin: 'U1234' });
        expect(kyb.submit).not.toHaveBeenCalled();
    });

    it('locks every action while a request is in flight', () => {
        renderStep({
            documents: ALL_PRIVATE_LIMITED,
            kyb: kybOf({ busyKey: `upload:${COMPANY_PAN.documentName}` }),
        });

        expect(buttonWithText('Back')).toBeDisabled();
        expect(buttonWithText('Activate Now')).toBeDisabled();
        expect(screen.getByPlaceholderText('Enter CIN')).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Remove Signatory Authority' })).toBeDisabled();
        expect(
            within(documentBox(COMPANY_PAN.documentName)).getByText('Uploading…')
        ).toBeInTheDocument();
    });
});
