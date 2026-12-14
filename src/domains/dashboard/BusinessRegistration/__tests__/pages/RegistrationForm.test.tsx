import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as Yup from 'yup';

import { paths } from '@routes/paths';
import { showToast } from '@src/slices/apiSlice';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import { setPaymentData } from '../../../payments/slices/payment';
import RegistrationForm from '../../pages/RegistrationForm';
import {
    clearCurrentApplication,
    setSubmittedApplication,
    updateApplicationData,
} from '../../slices/businessRegistrationSlice';
import { buildRegisterPath } from '../../utils/data';
import { friendlyVendorError } from '../../utils/vendorErrors';

const m = vi.hoisted(() => ({
    dispatch: vi.fn(),
    navigate: vi.fn(),
    setSearchParams: vi.fn(),
    scrollToFirstError: vi.fn(),
    getSurcharge: vi.fn(),
    getAllDocNames: vi.fn(),
    api: {
        getApplicationDetail: vi.fn(),
        saveDraftApplication: vi.fn(),
        sendApplicationToVendor: vi.fn(),
        startVendorPaymentPhase: vi.fn(),
        submitApplication: vi.fn(),
        syncApplicationDocuments: vi.fn(),
        uploadApplicationDocument: vi.fn(),
    },
    route: { entityType: 'private_limited' as string | undefined, params: new URLSearchParams() },
    state: {
        reducer: {
            auth: { id: 1, role: 'corporate' },
            businessRegistration: { currentApplication: {} as Record<string, unknown> },
        },
    },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(m.state),
    useAppDispatch: () => m.dispatch,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => m.navigate,
    useParams: () => ({ entityType: m.route.entityType }),
    useSearchParams: () => [m.route.params, m.setSearchParams],
}));

vi.mock('@src/services/surcharge', () => ({ getSurcharge: m.getSurcharge }));

vi.mock('../../api', () => m.api);

// Step 0 requires the first proposed name; the remaining steps carry no schema
// so the per-step vendor/document flows run without filling every field.
vi.mock('../../schema', async importOriginal => ({
    ...(await importOriginal<typeof import('../../schema')>()),
    getStepSchemas: () => [
        Yup.object({
            proposedNames: Yup.object({ first: Yup.string().required('First name is required') }),
        }),
        null,
        null,
        null,
        null,
    ],
    scrollToFirstError: m.scrollToFirstError,
}));

vi.mock('../../utils/proprietorDocuments', async importOriginal => ({
    ...(await importOriginal<typeof import('../../utils/proprietorDocuments')>()),
    getAllDocNames: m.getAllDocNames,
    docNidForPath: (p: string) => (p === 'documents.service.noc' ? 7 : undefined),
    personDocNid: (k: string) => (k === 'panCard' ? 3 : undefined),
}));

// Heavy children → light stand-ins. The ones the flows interact with expose
// buttons that drive Formik / the upload + draft-save contexts.
vi.mock('../../components/StepProgress', () => ({
    default: ({ steps, currentStep }: { steps: string[]; currentStep: number }) => (
        <div data-testid="current-step">{steps[currentStep]}</div>
    ),
}));
vi.mock('../../components/RelationshipManagerCard', () => ({ default: () => null }));
vi.mock('../../components/DigitalSignatureCard', () => ({ default: () => null }));
vi.mock('../../components/steps/proprietorship/BasicInformation', async () => {
    const { useFormikContext } = await import('formik');
    return {
        default: function MockBasicInformation() {
            const { setFieldValue } = useFormikContext();
            return (
                <button type="button" onClick={() => setFieldValue('proposedNames.first', 'Acme')}>
                    fill-name
                </button>
            );
        },
    };
});
vi.mock('../../components/steps/proprietorship/RegistrationFiling', async () => {
    const { useFormikContext } = await import('formik');
    return {
        default: function MockRegistrationFiling() {
            const { setFieldValue } = useFormikContext();
            return (
                <button type="button" onClick={() => setFieldValue('filingConfirmed', true)}>
                    confirm-filing
                </button>
            );
        },
    };
});
vi.mock('../../components/steps/proprietorship/DocumentsStep', async () => {
    const React = await import('react');
    const { DocumentUploadContext } = await import('../../context/documentUpload');
    const { DraftSaveContext } = await import('../../context/draftSave');
    return {
        default: function MockDocumentsStep() {
            const upload = React.useContext(DocumentUploadContext);
            const save = React.useContext(DraftSaveContext);
            const [out, setOut] = React.useState('');
            return (
                <div>
                    <button
                        type="button"
                        onClick={async () =>
                            setOut(
                                JSON.stringify(
                                    await upload?.('documents.directors.0.panCard', {
                                        name: 'p.pdf',
                                        base64: 'B64',
                                    })
                                )
                            )
                        }
                    >
                        upload-now
                    </button>
                    <button
                        type="button"
                        onClick={async () =>
                            setOut(String(await save?.({ proposedNames: { first: 'Saved' } })))
                        }
                    >
                        save-progress
                    </button>
                    <output data-testid="ctx-result">{out}</output>
                </div>
            );
        },
    };
});
vi.mock('../../components/steps/privateLimited/DirectorsKYC', () => ({ default: () => null }));
vi.mock('../../components/steps/opc/Shareholding', () => ({ default: () => null }));
vi.mock('../../components/steps/opc/DirectorNomineeKYC', () => ({ default: () => null }));
vi.mock('../../components/steps/llp/Contribution', () => ({ default: () => null }));
vi.mock('../../components/steps/partnership/CapitalContribution', () => ({ default: () => null }));
vi.mock('../../components/steps/partnership/PartnersKYC', () => ({ default: () => null }));
vi.mock('../../components/steps/proprietorship/gst/AddressDetails', () => ({ default: () => null }));
vi.mock('../../components/steps/proprietorship/gst/ApplicantDetails', () => ({ default: () => null }));
vi.mock('../../components/steps/proprietorship/gst/GstInformation', () => ({ default: () => null }));

const FORM_PATH = `${paths.businessRegistration.index}/${paths.businessRegistration.form}`;
const TRACKING_PATH = `${paths.businessRegistration.index}/${paths.businessRegistration.tracking}`;

const setup = ({
    entity = 'private_limited' as string | undefined,
    query = '',
    current = {} as Record<string, unknown>,
} = {}) => {
    m.route.entityType = entity;
    m.route.params = new URLSearchParams(query);
    m.state.reducer.businessRegistration.currentApplication = current;
    return render(<RegistrationForm />);
};

const stepLabel = () => screen.getByTestId('current-step').textContent;
const clickPrimary = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const dispatched = () => m.dispatch.mock.calls.map(c => c[0]);
const toast = (description: string, variant: 'error' | 'success' = 'error') =>
    showToast({ description, variant });

// A paid private-limited draft sitting on a given step.
const atStep = (step: number, extra: Record<string, unknown> = {}) =>
    setup({
        query: `applicationId=APP1&step=${step}`,
        current: {
            entityType: 'private_limited',
            applicationId: 'APP1',
            paymentCompleted: true,
            proposedNames: { first: 'Acme', second: '', third: '', fourth: '' },
            ...extra,
        },
    });

describe('RegistrationForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        Object.values(m.api).forEach(fn => fn.mockReset());
        m.api.saveDraftApplication.mockResolvedValue({ applicationId: 'APP1' });
        m.getSurcharge.mockReset().mockResolvedValue(false);
        m.getAllDocNames.mockReset().mockReturnValue([]);
    });

    describe('route guards & URL sync', () => {
        it('redirects to Choose Structure when the entity in the URL is invalid', () => {
            const { container } = setup({ entity: 'nonsense' });
            expect(m.navigate).toHaveBeenCalledWith(FORM_PATH, { replace: true });
            expect(container.querySelector('.ant-spin')).toBeInTheDocument();
            expect(screen.queryByTestId('current-step')).not.toBeInTheDocument();
        });

        it('clears a leftover draft belonging to a different entity', () => {
            setup({ current: { entityType: 'opc', applicationId: 'OPC1' } });
            expect(dispatched()).toContainEqual(clearCurrentApplication());
        });

        it('keeps a draft that matches the route entity', () => {
            setup({ current: { entityType: 'private_limited', applicationId: 'APP1' } });
            expect(dispatched()).not.toContainEqual(clearCurrentApplication());
        });

        it('mirrors the applicationId and current step into the URL (replace)', () => {
            setup({ current: { entityType: 'private_limited', applicationId: 'APP1' } });
            expect(m.setSearchParams).toHaveBeenCalledTimes(1);
            const [params, opts] = m.setSearchParams.mock.calls[0];
            expect((params as URLSearchParams).get('applicationId')).toBe('APP1');
            expect((params as URLSearchParams).get('step')).toBe('0');
            expect(opts).toEqual({ replace: true });
        });

        it('starts on the ?step= from the URL', () => {
            atStep(2);
            expect(stepLabel()).toBe('Shareholding');
        });
    });

    describe('step 0 → payment', () => {
        it('blocks Next and scrolls to the first error when the step is invalid', async () => {
            setup({ current: { entityType: 'private_limited' } });
            clickPrimary(/proceed to payment/i);
            await waitFor(() => expect(m.scrollToFirstError).toHaveBeenCalledTimes(1));
            expect(m.api.saveDraftApplication).not.toHaveBeenCalled();
            expect(dispatched().some(a => a.type === updateApplicationData.type)).toBe(false);
            expect(stepLabel()).toBe('Basic Information');
        });

        it('saves the draft (stripped) and hands pricing off to the shared payment page', async () => {
            m.api.saveDraftApplication.mockResolvedValue({
                applicationId: 'APP9',
                totalAmount: 1180,
                serviceName: 'Private Limited',
                description: '  Desc  ',
                about: '* Name approval\n* DIN',
                catalogId: 'c1',
            });
            m.getSurcharge.mockResolvedValue({ surcharge: '20' });
            setup({
                current: {
                    entityType: 'private_limited',
                    activitySearch: 'transient',
                    documents: { service: { noc: { name: 'noc.pdf', base64: 'AAA' } } },
                },
            });
            fireEvent.click(screen.getByText('fill-name'));
            clickPrimary(/proceed to payment/i);

            await waitFor(() => expect(m.navigate).toHaveBeenCalledWith(paths.dashboard.payments));

            const draftCall = m.api.saveDraftApplication.mock.calls[0][0];
            expect(draftCall).toEqual(
                expect.objectContaining({
                    userId: 1,
                    userType: 'corporate',
                    applicationId: undefined,
                    entityType: 'private_limited',
                })
            );
            expect(draftCall.applicationData).toEqual(
                expect.objectContaining({
                    step: 0,
                    entityType: 'private_limited',
                    proposedNames: expect.objectContaining({ first: 'Acme' }),
                    documents: { service: { noc: 'noc.pdf' } },
                })
            );
            expect(draftCall.applicationData).not.toHaveProperty('activitySearch');
            expect(m.getSurcharge).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                amount: 1180,
                accessKey: 'business_registration',
            });

            const draft = await m.api.saveDraftApplication.mock.results[0].value;
            expect(dispatched()).toContainEqual(
                updateApplicationData({ applicationId: 'APP9', draftPricing: draft })
            );
            expect(dispatched()).toContainEqual(
                setPaymentData({
                    billSummary: [
                        { key: 'Service', value: 'Business Registration' },
                        { key: 'Application ID', value: 'APP9' },
                    ],
                    paymentSummary: [
                        { key: 'Incorporation Fee', value: `₹ ${formatNumberWithLocalString(1000)}` },
                        { key: 'GST (18%)', value: `₹ ${formatNumberWithLocalString(180)}` },
                        { key: 'Platform Fee', value: `₹ ${formatNumberWithLocalString(20)}` },
                    ],
                    totalAmount: 1200,
                    title: 'Business Registration',
                    payload: {
                        accessKey: 'business_registration',
                        applicationId: 'APP9',
                        amount: 1180,
                        payCashback: false,
                        catalogId: 'c1',
                    },
                    url: 'officeAndBusiness/business-registration/payment',
                    successPath: buildRegisterPath('private_limited'),
                    navigatePath: buildRegisterPath('private_limited', { applicationId: 'APP9', step: 0 }),
                    paymentNote: { includes: ['Name approval', 'DIN'], description: 'Desc' },
                    variantOptions: undefined,
                    selectedVariantId: undefined,
                } as never)
            );
        });

        it('offers every catalog variant and preselects the first one', async () => {
            m.api.saveDraftApplication.mockResolvedValue({
                applicationId: 'APP9',
                totalAmount: 0,
                catalogId: null,
                variants: [
                    { vendorCatalogId: 'v1', variantName: 'Basic', price: 1180 },
                    { vendorCatalogId: 'v2', variantName: 'Premium', price: 2360 },
                ],
            });
            setup({ current: { entityType: 'private_limited' } });
            fireEvent.click(screen.getByText('fill-name'));
            clickPrimary(/proceed to payment/i);
            await waitFor(() => expect(m.navigate).toHaveBeenCalledWith(paths.dashboard.payments));

            const payment = dispatched().find(a => a.type === setPaymentData.type)?.payload;
            expect(m.getSurcharge).toHaveBeenCalledTimes(2);
            expect(payment.totalAmount).toBe(1180);
            expect(payment.payload).toEqual(
                expect.objectContaining({ amount: 1180, vendorCatalogId: 'v1', catalogId: undefined })
            );
            expect(payment.selectedVariantId).toBe('v1');
            expect(payment.variantOptions.map((o: { label: string; totalAmount: number }) => [o.label, o.totalAmount])).toEqual([
                ['Basic', 1180],
                ['Premium', 2360],
            ]);
            expect(payment.paymentSummary.map((i: { key: string }) => i.key)).toEqual([
                'Incorporation Fee',
                'GST (18%)',
            ]);
        });

        it('shows an error and stays on step 0 when the draft cannot be saved', async () => {
            m.api.saveDraftApplication.mockResolvedValue(false);
            setup({ current: { entityType: 'private_limited' } });
            fireEvent.click(screen.getByText('fill-name'));
            clickPrimary(/proceed to payment/i);
            await waitFor(() =>
                expect(dispatched()).toContainEqual(toast('Could not save your application. Please try again.'))
            );
            expect(m.navigate).not.toHaveBeenCalledWith(paths.dashboard.payments);
            expect(dispatched().some(a => a.type === setPaymentData.type)).toBe(false);
        });

        it('once paid, step 0 saves and continues without returning to payment', async () => {
            atStep(0);
            clickPrimary(/save & continue/i);
            await waitFor(() => expect(stepLabel()).toBe('Promoters KYC'));
            expect(m.api.saveDraftApplication).toHaveBeenCalledWith(
                expect.objectContaining({
                    applicationId: 'APP1',
                    vendorSync: false,
                    applicationData: expect.objectContaining({ step: 0 }),
                })
            );
            expect(m.navigate).not.toHaveBeenCalledWith(paths.dashboard.payments);
        });

        it('Back on step 0 returns to Choose Structure', () => {
            setup({ current: { entityType: 'private_limited' } });
            fireEvent.click(screen.getByRole('button', { name: /^back$/i }));
            expect(m.navigate).toHaveBeenCalledWith(FORM_PATH);
        });
    });

    describe('post-payment return', () => {
        it('marks the draft paid, starts the vendor payment phase once and lands on step 1', () => {
            setup({
                query: 'status=success&applicationId=APP1',
                current: { entityType: 'private_limited', applicationId: 'APP1' },
            });
            expect(stepLabel()).toBe('Promoters KYC');
            expect(dispatched()).toContainEqual(updateApplicationData({ paymentCompleted: true }));
            expect(m.api.startVendorPaymentPhase).toHaveBeenCalledTimes(1);
            expect(m.api.startVendorPaymentPhase).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APP1',
            });
        });
    });

    describe('per-step vendor sync', () => {
        it('KYC step syncs directors and advances on success', async () => {
            m.api.saveDraftApplication.mockResolvedValue({ applicationId: 'APP1', sync: { ok: true } });
            atStep(1);
            clickPrimary(/next/i);
            await waitFor(() => expect(stepLabel()).toBe('Shareholding'));
            expect(m.api.saveDraftApplication).toHaveBeenCalledTimes(1);
            expect(m.api.saveDraftApplication).toHaveBeenCalledWith(
                expect.objectContaining({
                    applicationId: 'APP1',
                    syncPhase: 'directors',
                    applicationData: expect.objectContaining({ step: 1 }),
                })
            );
        });

        it('blocks the KYC step with a friendly vendor error when sync.ok is false', async () => {
            m.api.saveDraftApplication.mockResolvedValue({
                applicationId: 'APP1',
                sync: { ok: false, error: 'ERR011: invalid PAN' },
            });
            atStep(1);
            clickPrimary(/next/i);
            await waitFor(() =>
                expect(dispatched()).toContainEqual(toast(friendlyVendorError('ERR011: invalid PAN')))
            );
            expect(stepLabel()).toBe('Promoters KYC');
        });

        it('blocks the KYC step when the sync save itself fails', async () => {
            m.api.saveDraftApplication.mockResolvedValue(false);
            atStep(1);
            clickPrimary(/next/i);
            await waitFor(() =>
                expect(dispatched()).toContainEqual(toast('Could not save your details. Please try again.'))
            );
            expect(stepLabel()).toBe('Promoters KYC');
        });

        it('Shareholding step syncs shareholders', async () => {
            m.api.saveDraftApplication.mockResolvedValue({ applicationId: 'APP1', sync: { ok: true } });
            atStep(2);
            clickPrimary(/next/i);
            await waitFor(() => expect(stepLabel()).toBe('Documents'));
            expect(m.api.saveDraftApplication).toHaveBeenCalledWith(
                expect.objectContaining({ syncPhase: 'shareholders' })
            );
        });

        it('Back from a later step stores the values and goes one step back', () => {
            atStep(2);
            fireEvent.click(screen.getByRole('button', { name: /^back$/i }));
            expect(stepLabel()).toBe('Promoters KYC');
            expect(dispatched().some(a => a.type === updateApplicationData.type)).toBe(true);
        });
    });

    describe('documents step', () => {
        const docs = {
            directors: [{ pan: 'abcde1234f' }],
            documents: {
                service: { noc: { name: 'noc.pdf', base64: 'NOC64' } },
                directors: [{ panCard: { name: 'pan.pdf', base64: 'PAN64' } }],
                director: { photo: 'already.jpg' },
            },
        };

        beforeEach(() => {
            m.getAllDocNames.mockReturnValue([
                'documents.service.noc',
                'documents.directors.0.panCard',
                'documents.director.photo',
            ]);
        });

        it('pushes only pending files (with vendor ids / person keys) and advances on success', async () => {
            m.api.syncApplicationDocuments.mockResolvedValue({ ok: true });
            atStep(3, docs);
            clickPrimary(/next/i);
            await waitFor(() => expect(stepLabel()).toBe('Incorporation'));
            expect(m.api.syncApplicationDocuments).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APP1',
                documents: [
                    {
                        docType: 'service_noc',
                        personKey: null,
                        fileName: 'noc.pdf',
                        fileString: 'NOC64',
                        documentNid: 7,
                    },
                    {
                        docType: 'directors_0_panCard',
                        personKey: 'ABCDE1234F',
                        fileName: 'pan.pdf',
                        fileString: 'PAN64',
                        documentNid: 3,
                    },
                ],
            });
            // Draft is persisted (fire-and-forget) after a successful upload.
            expect(m.api.saveDraftApplication).toHaveBeenCalledWith(
                expect.objectContaining({ applicationData: expect.objectContaining({ step: 3 }) })
            );
        });

        it('blocks the step when the documents sync has no response', async () => {
            m.api.syncApplicationDocuments.mockResolvedValue(false);
            atStep(3, docs);
            clickPrimary(/next/i);
            await waitFor(() =>
                expect(dispatched()).toContainEqual(toast(friendlyVendorError('document upload failed')))
            );
            expect(stepLabel()).toBe('Documents');
            expect(m.api.saveDraftApplication).not.toHaveBeenCalled();
        });

        it('blocks the step with the mapped vendor error', async () => {
            m.api.syncApplicationDocuments.mockResolvedValue({ error: 'OCR: PAN does not match the provided PAN' });
            atStep(3, docs);
            clickPrimary(/next/i);
            await waitFor(() =>
                expect(dispatched()).toContainEqual(
                    toast(friendlyVendorError('OCR: PAN does not match the provided PAN'))
                )
            );
            expect(stepLabel()).toBe('Documents');
        });

        it('skips the sync when every document is already uploaded', async () => {
            atStep(3, {
                documents: { service: { noc: 'noc.pdf' }, directors: [{ panCard: 'pan.pdf' }] },
            });
            clickPrimary(/next/i);
            await waitFor(() => expect(stepLabel()).toBe('Incorporation'));
            expect(m.api.syncApplicationDocuments).not.toHaveBeenCalled();
        });
    });

    describe('on-the-go document upload & save progress (contexts)', () => {
        it('uploads a single doc against the right person and maps vendor errors', async () => {
            m.api.syncApplicationDocuments.mockResolvedValue({ error: 'OCR: name does not match the provided name' });
            atStep(3, { directors: [{ passportNumber: 'p1234' }] });
            fireEvent.click(screen.getByText('upload-now'));
            await waitFor(() =>
                expect(JSON.parse(screen.getByTestId('ctx-result').textContent || '{}')).toEqual({
                    ok: false,
                    error: friendlyVendorError('OCR: name does not match the provided name'),
                })
            );
            expect(m.api.syncApplicationDocuments).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APP1',
                documents: [
                    {
                        docType: 'directors_0_panCard',
                        personKey: 'P1234',
                        fileName: 'p.pdf',
                        fileString: 'B64',
                        documentNid: 3,
                    },
                ],
            });
        });

        it('reports ok on success and a retry message on no response', async () => {
            m.api.syncApplicationDocuments.mockResolvedValueOnce({}).mockResolvedValueOnce(false);
            atStep(3);
            fireEvent.click(screen.getByText('upload-now'));
            await waitFor(() => expect(screen.getByTestId('ctx-result')).toHaveTextContent('{"ok":true}'));
            fireEvent.click(screen.getByText('upload-now'));
            await waitFor(() =>
                expect(screen.getByTestId('ctx-result')).toHaveTextContent(
                    'The upload didn’t complete — please try again.'
                )
            );
        });

        it('skips the on-the-go upload while there is no applicationId yet', async () => {
            setup({ query: 'step=3', current: { entityType: 'private_limited', paymentCompleted: true } });
            fireEvent.click(screen.getByText('upload-now'));
            await waitFor(() =>
                expect(screen.getByTestId('ctx-result')).toHaveTextContent('{"ok":false,"skipped":true}')
            );
            expect(m.api.syncApplicationDocuments).not.toHaveBeenCalled();
        });

        it('save progress stores a newly created draft id and confirms', async () => {
            m.api.saveDraftApplication.mockResolvedValue({ applicationId: 'NEW1' });
            atStep(3);
            fireEvent.click(screen.getByText('save-progress'));
            await waitFor(() => expect(screen.getByTestId('ctx-result')).toHaveTextContent('true'));
            expect(m.api.saveDraftApplication).toHaveBeenCalledWith(
                expect.objectContaining({
                    applicationId: 'APP1',
                    applicationData: expect.objectContaining({
                        proposedNames: { first: 'Saved' },
                        step: 3,
                    }),
                })
            );
            expect(dispatched()).toContainEqual(updateApplicationData({ applicationId: 'NEW1' }));
            expect(dispatched()).toContainEqual(toast('Your progress has been saved.', 'success'));
        });

        it('save progress reports failure', async () => {
            m.api.saveDraftApplication.mockResolvedValue(false);
            atStep(3);
            fireEvent.click(screen.getByText('save-progress'));
            await waitFor(() => expect(screen.getByTestId('ctx-result')).toHaveTextContent('false'));
            expect(dispatched()).toContainEqual(toast('Could not save your progress. Please try again.'));
        });
    });

    describe('final submit', () => {
        const confirmAndFile = async () => {
            expect(screen.getByRole('button', { name: /file smart form/i })).toBeDisabled();
            fireEvent.click(screen.getByText('confirm-filing'));
            await waitFor(() => expect(screen.getByRole('button', { name: /file smart form/i })).toBeEnabled());
            clickPrimary(/file smart form/i);
        };

        it('submits, files with the vendor and opens tracking', async () => {
            const result = { applicationId: 'APP1', status: 'SUBMITTED' };
            m.api.submitApplication.mockResolvedValue(result);
            m.api.sendApplicationToVendor.mockResolvedValue({ vendorStatus: 'SENT' });
            atStep(4, { activitySearch: 'x', documents: { service: { noc: { name: 'n.pdf', base64: 'Z' } } } });
            await confirmAndFile();

            await waitFor(() => expect(m.navigate).toHaveBeenCalledWith(TRACKING_PATH, { state: result }));
            const submitCall = m.api.submitApplication.mock.calls[0][0];
            expect(submitCall).toEqual(
                expect.objectContaining({
                    userId: 1,
                    userType: 'corporate',
                    applicationId: 'APP1',
                    entityType: 'private_limited',
                })
            );
            expect(submitCall.applicationData).not.toHaveProperty('activitySearch');
            expect(submitCall.applicationData.documents).toEqual({ service: { noc: 'n.pdf' } });
            expect(submitCall.applicationData.filingConfirmed).toBe(true);
            expect(m.api.sendApplicationToVendor).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APP1',
            });
            expect(dispatched()).toContainEqual(setSubmittedApplication(result));
        });

        it('does not mark submitted when the vendor filing fails', async () => {
            m.api.submitApplication.mockResolvedValue({ applicationId: 'APP1' });
            m.api.sendApplicationToVendor.mockResolvedValue({ vendorStatus: 'FAILED', error: 'Invalid pincode' });
            atStep(4);
            await confirmAndFile();
            await waitFor(() =>
                expect(dispatched()).toContainEqual(toast(friendlyVendorError('Invalid pincode')))
            );
            expect(m.navigate).not.toHaveBeenCalledWith(TRACKING_PATH, expect.anything());
            expect(dispatched().some(a => a.type === setSubmittedApplication.type)).toBe(false);
        });

        it('shows the generic vendor fallback when the filing call returns nothing', async () => {
            m.api.submitApplication.mockResolvedValue({ applicationId: 'APP1' });
            m.api.sendApplicationToVendor.mockResolvedValue(false);
            atStep(4);
            await confirmAndFile();
            await waitFor(() => expect(dispatched()).toContainEqual(toast(friendlyVendorError(undefined))));
            expect(m.navigate).not.toHaveBeenCalledWith(TRACKING_PATH, expect.anything());
        });

        it('shows an error and skips vendor filing when submit fails', async () => {
            m.api.submitApplication.mockResolvedValue(false);
            atStep(4);
            await confirmAndFile();
            await waitFor(() =>
                expect(dispatched()).toContainEqual(toast('Could not submit your application. Please try again.'))
            );
            expect(m.api.sendApplicationToVendor).not.toHaveBeenCalled();
        });
    });

    describe('resume from an existing application (reload recovery)', () => {
        it('rehydrates the draft from the server, restoring vendor-confirmed documents', async () => {
            let resolveDetail: (v: unknown) => void = () => undefined;
            m.api.getApplicationDetail.mockImplementation(
                () =>
                    new Promise(r => {
                        resolveDetail = r;
                    })
            );
            const { container } = setup({ query: 'applicationId=APPX&step=1', current: {} });
            expect(container.querySelector('.ant-spin')).toBeInTheDocument();
            expect(m.api.getApplicationDetail).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APPX',
            });

            resolveDetail({
                applicationId: 'APPX',
                entityType: 'private_limited',
                paymentStatus: 'COMPLETED',
                applicationData: { documents: { service: { noc: 'noc.pdf' } } },
                documents: [
                    { docType: 'directors_0_panCard', fileName: 'pan.pdf' },
                    { docType: 'service_noc', fileName: 'noc.pdf', fileString: 'never-sent' },
                ],
            });

            await waitFor(() => expect(screen.getByTestId('current-step')).toHaveTextContent('Promoters KYC'));
            expect(dispatched()).toContainEqual(
                updateApplicationData({
                    documents: { service: { noc: '' }, directors: [{ panCard: 'pan.pdf' }] },
                    entityType: 'private_limited' as never,
                    applicationId: 'APPX',
                    paymentCompleted: true,
                })
            );
        });

        it('renders the form without seeding when the detail call fails', async () => {
            m.api.getApplicationDetail.mockResolvedValue(false);
            setup({ query: 'applicationId=APPX', current: {} });
            await waitFor(() => expect(screen.getByTestId('current-step')).toHaveTextContent('Basic Information'));
            expect(dispatched().some(a => a.type === updateApplicationData.type)).toBe(false);
        });

        it('does not refetch when the store already holds the same application', () => {
            setup({
                query: 'applicationId=APP1',
                current: { entityType: 'private_limited', applicationId: 'APP1' },
            });
            expect(m.api.getApplicationDetail).not.toHaveBeenCalled();
            expect(stepLabel()).toBe('Basic Information');
        });
    });
});
