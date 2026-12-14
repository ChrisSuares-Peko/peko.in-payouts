import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { getAddresses } from '../../../profile/api/address';
import { getCompanyInfo } from '../../../profile/api/companyInfo';
import {
    getPostpaidApplication,
    getPostpaidForm,
    savePostpaidApplication,
} from '../../api/postpaidApi';
import ApplyStep from '../../pages/ApplyStep';
import { ApplyStep as ApplyStepKey, PostpaidApplication } from '../../types';
import {
    application,
    filledDraft,
    form,
    installMatchMedia,
    submittedApplication,
} from '../fixtures/application';

const mockNavigate = vi.fn();
const mockDispatch = vi.fn();

vi.mock('react-router-dom', async importOriginal => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => mockNavigate,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: vi.fn((payload: any) => ({ type: 'toast/show', payload })),
}));

vi.mock('../../api/postpaidApi', () => ({
    getPostpaidForm: vi.fn(),
    getPostpaidApplication: vi.fn(),
    savePostpaidApplication: vi.fn(),
    uploadPostpaidDocument: vi.fn(),
    deletePostpaidDocument: vi.fn(),
}));

vi.mock('../../../profile/api/companyInfo', () => ({ getCompanyInfo: vi.fn() }));
vi.mock('../../../profile/api/address', () => ({ getAddresses: vi.fn() }));

const renderStep = (step: ApplyStepKey) =>
    render(
        <MemoryRouter initialEntries={[`/postpaid/apply/${step}`]}>
            <Routes>
                <Route path="/postpaid/apply/:step" element={<ApplyStep step={step} />} />
                <Route path="/postpaid/application" element={<p>status page</p>} />
            </Routes>
        </MemoryRouter>
    );

const givenApplication = (value: PostpaidApplication | null) =>
    (getPostpaidApplication as unknown as Mock).mockResolvedValue({ application: value });

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 11 },
                user: { user: { companyName: 'Acme' } },
            },
        })
    );
    (useAppDispatch as unknown as Mock).mockReturnValue(mockDispatch);
    (getPostpaidForm as unknown as Mock).mockResolvedValue({
        form,
        settings: { paymentDays: 20, retryDays: [], eligibleServices: [] },
    });
    (getCompanyInfo as unknown as Mock).mockResolvedValue({
        gstNumber: '29ABCDE1234F1Z5',
        panNumber: 'ABCDE1234F',
    });
    (getAddresses as unknown as Mock).mockResolvedValue({
        addressDetails: [
            {
                addressLine1: '12 MG Road',
                addressLine2: '',
                city: 'Bengaluru',
                state: 'Karnataka',
                pincode: '560001',
                default: 1,
            },
        ],
    });
    (savePostpaidApplication as unknown as Mock).mockResolvedValue({
        ok: true,
        application: application({ answers: { companyName: 'Acme' } }),
    });
});

describe('ApplyStep business', () => {
    it('prefills from the profile, saves a draft and validates before continuing', async () => {
        givenApplication(null);
        renderStep('business');

        await waitFor(() =>
            expect(screen.getByPlaceholderText('Registered name')).toHaveValue('Acme')
        );
        expect(
            screen.getByText(
                'We’ve filled in what we already know from your Peko account. Check it and complete the rest.'
            )
        ).toBeInTheDocument();
        expect(screen.getByPlaceholderText('GSTIN')).toHaveValue('29ABCDE1234F1Z5');
        expect(screen.getByPlaceholderText('PIN code')).toHaveValue('560001');
        expect(screen.getByText('Cancel')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Save draft'));
        await waitFor(() => expect(savePostpaidApplication).toHaveBeenCalledTimes(1));
        expect(savePostpaidApplication).toHaveBeenCalledWith(
            { userType: 'corporate', userId: 11 },
            {
                answers: expect.objectContaining({
                    companyName: 'Acme',
                    gstin: '29ABCDE1234F1Z5',
                    pinCode: '560001',
                }),
                submit: false,
            }
        );
        await waitFor(() =>
            expect(mockDispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({ description: 'Draft saved.' }),
                })
            )
        );
        expect(mockNavigate).not.toHaveBeenCalled();

        fireEvent.change(screen.getByPlaceholderText('PIN code'), { target: { value: '5600' } });
        fireEvent.click(screen.getByText('Continue'));
        await waitFor(() =>
            expect(screen.getByText('Enter a 6-digit PIN code')).toBeInTheDocument()
        );
        expect(mockNavigate).not.toHaveBeenCalled();

        fireEvent.change(screen.getByPlaceholderText('PIN code'), { target: { value: '560001' } });
        fireEvent.click(screen.getByText('Continue'));
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/postpaid/apply/documents'));
        expect(savePostpaidApplication).toHaveBeenLastCalledWith(
            { userType: 'corporate', userId: 11 },
            { answers: expect.objectContaining({ pinCode: '560001' }), submit: false }
        );
    });

    it('sends a submitted application to the status page', async () => {
        givenApplication(submittedApplication());
        renderStep('business');

        await waitFor(() => expect(screen.getByText('status page')).toBeInTheDocument());
    });
});

describe('ApplyStep documents', () => {
    it('lists the slots for a draft and continues to the signatory step', async () => {
        givenApplication(filledDraft());
        renderStep('documents');

        await waitFor(() => expect(screen.getByText('Company PAN card')).toBeInTheDocument());
        expect(screen.getByText('company-pan.pdf')).toBeInTheDocument();
        expect(screen.queryByText('Board resolution')).not.toBeInTheDocument();
        expect(screen.getByText(/Draft saved 14 Jul 2026/)).toBeInTheDocument();

        fireEvent.click(screen.getByText('Continue'));
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/postpaid/apply/signatory'));
    });

    it('asks for the business details first when there is no draft yet', async () => {
        givenApplication(null);
        renderStep('documents');

        await waitFor(() =>
            expect(
                screen.getByText(
                    'Save your business details first so we can attach documents to your application.'
                )
            ).toBeInTheDocument()
        );
        expect(screen.queryByText('Save draft')).not.toBeInTheDocument();
    });
});

describe('ApplyStep review', () => {
    it('shows the answers and documents, then submits and goes to the status page', async () => {
        givenApplication(filledDraft());
        (savePostpaidApplication as unknown as Mock).mockResolvedValue({
            ok: true,
            application: submittedApplication(),
        });
        renderStep('review');

        await waitFor(() => expect(screen.getByText('Acme')).toBeInTheDocument());
        expect(screen.getByText('company-pan.pdf')).toBeInTheDocument();
        expect(screen.getByText('Ananya Rao')).toBeInTheDocument();
        expect(screen.getAllByText('Edit')).toHaveLength(4);

        fireEvent.click(screen.getByText('Submit application'));
        await waitFor(() =>
            expect(savePostpaidApplication).toHaveBeenCalledWith(
                { userType: 'corporate', userId: 11 },
                { answers: expect.objectContaining({ companyName: 'Acme' }), submit: true }
            )
        );
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/postpaid/application'));
    });

    it('lists server validation errors with links to the right step', async () => {
        givenApplication(filledDraft());
        (savePostpaidApplication as unknown as Mock).mockResolvedValue({
            ok: false,
            fieldErrors: { signatoryName: 'Full name is required' },
            documentErrors: { pan: 'Company PAN card is required' },
        });
        renderStep('review');

        await waitFor(() => expect(screen.getByText('Submit application')).toBeInTheDocument());
        fireEvent.click(screen.getByText('Submit application'));

        await waitFor(() =>
            expect(
                screen.getByText('Please fix the following before you submit')
            ).toBeInTheDocument()
        );
        expect(mockNavigate).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('Full name is required'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/apply/signatory');
        fireEvent.click(screen.getByText('Company PAN card is required'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/apply/documents');
    });
});
