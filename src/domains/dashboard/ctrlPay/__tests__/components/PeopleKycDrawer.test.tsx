import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import { getDocuments } from '../../api/onboardingApi';
import DocumentsStep from '../../components/onboarding/DocumentsStep';
import { CtrlPayOnboarding } from '../../hooks/useCtrlPayOnboarding';
import { OnboardingChecklist } from '../../types/onboarding';
import { KycPacketError, buildKycPacket, kycFileProblem } from '../../utils/kycPacket';
import { peopleKycConfigFor } from '../../utils/peopleKyc';
import { checklistDocument, companyChecklist, onboardingStatus } from '../fixtures';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));
vi.mock('../../api/onboardingApi', () => ({ getDocuments: vi.fn() }));
vi.mock('../../utils/kycRaster', () => ({
    KycFileError: class extends Error {},
    rasterizeImageFile: vi.fn(),
    rasterizePdf: vi.fn(),
    shrinkRasterPage: vi.fn(),
}));
vi.mock('../../utils/kycPacket', async () => ({
    ...(await vi.importActual<typeof import('../../utils/kycPacket')>('../../utils/kycPacket')),
    kycFileProblem: vi.fn(),
    buildKycPacket: vi.fn(),
}));

const BENEFICIAL_OWNERS_SLOT = 'KYC_OF_BENEFICIAL_OWNER_MANAGERS_OFFICERS';

const actions = {
    uploadDocument: vi.fn(),
    withdrawDocument: vi.fn(),
    viewDocument: vi.fn(),
    submitApplication: vi.fn(),
};

const packet = new File(['%PDF-1.7'], 'beneficial-owners-kyc.pdf', { type: 'application/pdf' });

const ownersChecklist = (): OnboardingChecklist =>
    companyChecklist({
        entityDocuments: [
            checklistDocument(
                'CERTIFICATE_OF_INCORPORATION',
                'NOT_UPLOADED',
                'Certificate of Incorporation'
            ),
            checklistDocument(BENEFICIAL_OWNERS_SLOT, 'NOT_UPLOADED', 'KYC of beneficial owner'),
        ],
    });

const renderStep = (checklist: OnboardingChecklist) => {
    vi.mocked(getDocuments).mockResolvedValue(checklist);
    return render(
        <DocumentsStep
            status={onboardingStatus('CKYC_BULK_PENDING')}
            isSaving={false}
            actions={actions as unknown as CtrlPayOnboarding['actions']}
            onBack={vi.fn()}
        />
    );
};

const openPeopleForm = async (title: string) => {
    await screen.findByText('Certificate of Incorporation');
    const attach = screen
        .getAllByRole('button', { name: /Attach$/ })
        .find(button => !button.closest('.ant-upload')) as HTMLElement;
    fireEvent.click(attach);
    await screen.findByText(title);
};

const person = (label: string) => screen.getByRole('region', { name: label });

const fillPerson = async (label: string, name: string, pan: File, id: File) => {
    const section = person(label);
    fireEvent.change(within(section).getByPlaceholderText('Name as on the PAN card'), {
        target: { value: name },
    });
    const [panInput, idInput] = Array.from(
        section.querySelectorAll<HTMLInputElement>('input[type="file"]')
    );
    fireEvent.change(panInput, { target: { files: [pan] } });
    await within(section).findByText(pan.name);
    fireEvent.change(idInput, { target: { files: [id] } });
    await within(section).findByText(id.name);
};

const combineButton = () => screen.getByRole('button', { name: 'Combine and upload' });

beforeEach(() => {
    vi.clearAllMocks();
    (useAppDispatch as unknown as Mock).mockReturnValue(vi.fn());
    vi.mocked(kycFileProblem).mockResolvedValue(null);
    vi.mocked(buildKycPacket).mockResolvedValue(packet);
    actions.uploadDocument.mockResolvedValue(true);
});

describe('CTRLPay documents: beneficial owners', { timeout: 20000 }, () => {
    it('asks for the people instead of a file, then uploads one combined PDF', async () => {
        const summary =
            'Add up to 10 people with their PAN card and one ID document. We combine them into one PDF.';
        const { container } = renderStep(ownersChecklist());
        await screen.findByText('KYC of beneficial owner');
        expect(screen.queryByText(summary)).not.toBeInTheDocument();
        expect(container.querySelectorAll('input[type="file"]')).toHaveLength(2);

        await openPeopleForm("Beneficial owners' KYC");
        expect(screen.getByText(summary)).toBeInTheDocument();
        expect(
            screen.getByText(
                'Include each beneficial owner, manager or officer who acts for the business.'
            )
        ).toBeInTheDocument();
        const owner = within(person('Beneficial owner 1'));
        expect(owner.getByText('PDF, JPG, PNG or TIFF.')).toBeInTheDocument();
        expect(
            owner.getByText(
                'Any one of: Aadhaar (masked to the last 4 digits), passport, voter ID, driving licence, NREGA job card or NPR letter. PDF, JPG, PNG or TIFF.'
            )
        ).toBeInTheDocument();
        expect(document.querySelector('.ant-drawer-content')).not.toHaveTextContent(/\d+ ?MB/);
        const pan = new File(['pan'], 'rahul-pan.pdf', { type: 'application/pdf' });
        const id = new File(['id'], 'rahul-passport.jpg', { type: 'image/jpeg' });
        await fillPerson('Beneficial owner 1', 'Rahul Sharma ', pan, id);
        await waitFor(() => expect(combineButton()).toBeEnabled());
        fireEvent.click(combineButton());

        await waitFor(() =>
            expect(actions.uploadDocument).toHaveBeenCalledWith(
                BENEFICIAL_OWNERS_SLOT,
                packet,
                undefined
            )
        );
        expect(kycFileProblem).toHaveBeenCalledWith(pan);
        expect(kycFileProblem).toHaveBeenCalledWith(id);
        expect(buildKycPacket).toHaveBeenCalledWith(peopleKycConfigFor(BENEFICIAL_OWNERS_SLOT), [
            { name: 'Rahul Sharma', pan, idDocument: id },
        ]);
        await waitFor(() => expect(getDocuments).toHaveBeenCalledTimes(2));
    });

    it('adds up to 10 people and renumbers them after one is removed', async () => {
        renderStep(ownersChecklist());
        await openPeopleForm("Beneficial owners' KYC");
        const add = screen.getByRole('button', { name: /Add another beneficial owner/ });

        expect(screen.getByText('1 of 10 added')).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Remove Beneficial owner 1' })
        ).not.toBeInTheDocument();
        Array.from({ length: 9 }).forEach(() => fireEvent.click(add));

        await screen.findByText('10 of 10 added');
        expect(screen.getAllByRole('region', { name: /^Beneficial owner \d+$/ })).toHaveLength(10);
        expect(add).toBeDisabled();

        fireEvent.change(
            within(person('Beneficial owner 4')).getByPlaceholderText('Name as on the PAN card'),
            { target: { value: 'Fourth Person' } }
        );
        fireEvent.click(screen.getByRole('button', { name: 'Remove Beneficial owner 3' }));

        await screen.findByText('9 of 10 added');
        expect(add).toBeEnabled();
        expect(
            within(person('Beneficial owner 3')).getByPlaceholderText('Name as on the PAN card')
        ).toHaveValue('Fourth Person');
        expect(
            screen.queryByRole('region', { name: 'Beneficial owner 10' })
        ).not.toBeInTheDocument();
    });

    it('explains a refused file next to it and keeps it out of the PDF', async () => {
        renderStep(ownersChecklist());
        await openPeopleForm("Beneficial owners' KYC");
        vi.mocked(kycFileProblem).mockResolvedValueOnce(
            'This PDF is password-protected. Attach a copy without a password.'
        );
        const [panInput] = Array.from(
            person('Beneficial owner 1').querySelectorAll<HTMLInputElement>('input[type="file"]')
        );

        fireEvent.change(panInput, {
            target: { files: [new File(['pan'], 'e-pan.pdf', { type: 'application/pdf' })] },
        });

        expect(
            await screen.findByText(
                'This PDF is password-protected. Attach a copy without a password.'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('e-pan.pdf')).not.toBeInTheDocument();
        expect(combineButton()).toBeDisabled();
        expect(buildKycPacket).not.toHaveBeenCalled();
    });

    it('shows why the files could not be combined and uploads nothing', async () => {
        vi.mocked(buildKycPacket).mockRejectedValue(
            new KycPacketError(
                'The combined PDF is too large even after compression. Attach smaller files or fewer pages.'
            )
        );
        renderStep(ownersChecklist());
        await openPeopleForm("Beneficial owners' KYC");
        await fillPerson(
            'Beneficial owner 1',
            'Rahul Sharma',
            new File(['pan'], 'pan.pdf', { type: 'application/pdf' }),
            new File(['id'], 'id.pdf', { type: 'application/pdf' })
        );
        await waitFor(() => expect(combineButton()).toBeEnabled());
        fireEvent.click(combineButton());

        expect(
            await screen.findByText(
                'The combined PDF is too large even after compression. Attach smaller files or fewer pages.'
            )
        ).toBeInTheDocument();
        expect(actions.uploadDocument).not.toHaveBeenCalled();
        expect(person('Beneficial owner 1')).toBeInTheDocument();
    });

    it('asks an LLP for its designated partners', async () => {
        renderStep(
            companyChecklist({
                constitutionCode: 'J',
                constitutionDescription: 'Limited Liability Partnership',
                entityDocuments: [
                    checklistDocument('LLP_AGREEMENT', 'NOT_UPLOADED', 'LLP Agreement'),
                    checklistDocument(
                        'KYC_OF_DESIGNATED_PARTNERS',
                        'NOT_UPLOADED',
                        'KYC Documents of Designated Partners'
                    ),
                ],
            })
        );
        const summary =
            'Add up to 10 designated partners with their PAN card and one ID document. We combine them into one PDF.';
        await screen.findByText('KYC Documents of Designated Partners');
        expect(screen.queryByText(summary)).not.toBeInTheDocument();
        const attach = screen
            .getAllByRole('button', { name: /Attach$/ })
            .find(button => !button.closest('.ant-upload')) as HTMLElement;
        fireEvent.click(attach);

        expect(await screen.findByText("Designated partners' KYC")).toBeInTheDocument();
        expect(screen.getByText(summary)).toBeInTheDocument();
        expect(screen.getByText('Include each designated partner of the LLP.')).toBeInTheDocument();
        expect(person('Designated partner 1')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: /Add another designated partner/ })
        ).toBeInTheDocument();
    });
});
