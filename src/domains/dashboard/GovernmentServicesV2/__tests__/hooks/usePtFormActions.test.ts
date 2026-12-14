import { act, renderHook, waitFor } from '@testing-library/react';
import { RcFile } from 'antd/es/upload';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { VendorServiceDocument, submitGovernmentServiceApplicationApi } from '../../apis';
import { submitPtFilingApi, uploadPtDocumentApi } from '../../apis/pt';
import usePtFormActions from '../../hooks/usePtFormActions';
import { PtApplicationValues, Service } from '../../types';
import { EMPTY_PT_VALUES } from '../../utils/ptForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
}));

vi.mock('../../apis/pt', () => ({
    submitPtFilingApi: vi.fn(),
    uploadPtDocumentApi: vi.fn(),
}));

const mockNavigate = vi.fn();
const setFieldValue = vi.fn();
const validateForm = vi.fn();
const setTouched = vi.fn();
const setErrors = vi.fn();
const setCurrentStep = vi.fn();

const mockService: Service = {
    id: 2,
    serviceId: 31,
    name: 'Professional Tax Registration',
    slug: 'pt-registration',
    accessKey: 'govt_pt',
    description: 'Register for PT',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const vendorDocuments = [
    { doc_name: 'Partnership Deed', document_Nid: 11 },
    { doc_name: 'Property Tax Receipt', document_Nid: 12 },
    { doc_name: 'Electricity Bill', document_Nid: 13 },
    { doc_name: 'PAN Card', document_Nid: 14 },
] as VendorServiceDocument[];

const uploaded = (key: number) => ({ [String(key)]: { docUrl: `https://cdn/${key}.pdf`, fileName: `${key}.pdf` } });

const values: PtApplicationValues = {
    ...EMPTY_PT_VALUES,
    certificateType: 'ptec',
    zone: 'Z1',
    categoryType: 'Individual',
};

const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

type Params = Parameters<typeof usePtFormActions>[0];

const setup = (overrides: Partial<Params> = {}) =>
    renderHook(() =>
        usePtFormActions({
            values,
            setFieldValue,
            validateForm,
            setTouched,
            setErrors,
            userId: 1,
            role: 'corporate',
            selectedService: mockService,
            applicationRowId: 7,
            engagementId: 'ENG-1',
            vendorApplicationId: 500,
            entityType: 'Partnership',
            businessName: 'Acme & Co',
            isChennai: false,
            vendorDocuments,
            currentStep: 0,
            setCurrentStep,
            navigate: mockNavigate,
            ...overrides,
        })
    );

describe('usePtFormActions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        validateForm.mockResolvedValue({});
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (submitPtFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        (uploadPtDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/new.pdf' });
    });

    describe('handleNext', () => {
        it('touches every field and reports errors without advancing when invalid', async () => {
            const errors = { certificateType: 'Required' };
            validateForm.mockResolvedValue(errors);
            const { result } = setup();

            await act(() => result.current.handleNext());

            const touched = setTouched.mock.calls[0][0];
            expect(Object.keys(touched)).toEqual(Object.keys(EMPTY_PT_VALUES));
            expect(Object.values(touched).every(Boolean)).toBe(true);
            expect(setTouched.mock.calls[0][1]).toBe(false);
            expect(setErrors).toHaveBeenCalledWith(errors);
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('clears Chennai-only fields before saving outside Chennai', async () => {
            const { result } = setup();

            await act(() => result.current.handleNext());

            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_pt',
                applicationId: 7,
                formData: { ptForm: { ...values, zone: '', categoryType: '' }, currentStep: 1 },
            });
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });

        it('keeps Chennai fields for a Chennai business', async () => {
            const { result } = setup({ isChennai: true });

            await act(() => result.current.handleNext());

            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.ptForm).toEqual(values);
        });

        it('advances without saving when there is no application row', async () => {
            const { result } = setup({ applicationRowId: null });

            await act(() => result.current.handleNext());

            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });
    });

    describe('documents gate', () => {
        it('requires the constitution doc that matches the entity type', () => {
            expect(setup().result.current.requiredDocNames).toEqual(['Partnership Deed']);
        });

        it('requires no constitution doc when the vendor checklist lacks it or the entity needs none', () => {
            expect(setup({ entityType: 'Trust' }).result.current.requiredDocNames).toEqual([]);
            expect(setup({ entityType: 'Proprietorship' }).result.current.requiredDocNames).toEqual([]);
        });

        it.each([
            ['constitution doc', uploaded(12)],
            ['business place proof', uploaded(11)],
        ])('blocks Continue when the %s is missing', async (_, documents) => {
            const { result } = setup({ currentStep: 1, values: { ...values, documents } });

            await act(() => result.current.handleDocumentsNext());

            expect(mockDispatch).toHaveBeenCalledWith(toast('Please upload the missing documents.', 'error'));
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('accepts any one place-proof document alongside the constitution doc', async () => {
            const documents = { ...uploaded(11), ...uploaded(13) };
            const { result } = setup({ currentStep: 1, values: { ...values, documents } });

            await act(() => result.current.handleDocumentsNext());

            expect(mockDispatch).not.toHaveBeenCalled();
            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData).toEqual({
                ptForm: { ...values, documents },
                currentStep: 2,
            });
            expect(setCurrentStep).toHaveBeenCalledWith(2);
        });

        it('does not demand place proof when the vendor lists none', async () => {
            const { result } = setup({
                currentStep: 1,
                entityType: 'Proprietorship',
                vendorDocuments: [vendorDocuments[3]],
            });

            await act(() => result.current.handleDocumentsNext());

            expect(setCurrentStep).toHaveBeenCalledWith(2);
        });

        it('treats an entry without a URL as not uploaded', async () => {
            const documents = { '11': { docUrl: null, fileName: 'deed.pdf' }, ...uploaded(12) };
            const { result } = setup({ currentStep: 1, values: { ...values, documents } });

            await act(() => result.current.handleDocumentsNext());

            expect(setCurrentStep).not.toHaveBeenCalled();
        });
    });

    describe('document upload', () => {
        const pdf = new File(['%PDF'], 'deed.pdf', { type: 'application/pdf' }) as unknown as RcFile;

        it('rejects a disallowed file type without uploading', () => {
            const { result } = setup();
            const txt = new File(['x'], 'notes.txt', { type: 'text/plain' }) as unknown as RcFile;

            expect(result.current.handleDocumentFileSelect(vendorDocuments[0])(txt)).toBe(false);
            expect(uploadPtDocumentApi).not.toHaveBeenCalled();
        });

        it('uploads the file and stores its URL on success', async () => {
            const { result } = setup();

            act(() => {
                expect(result.current.handleDocumentFileSelect(vendorDocuments[0])(pdf)).toBe(false);
            });

            await waitFor(() => expect(setFieldValue).toHaveBeenCalled());
            expect(uploadPtDocumentApi).toHaveBeenCalledWith(1, 'corporate', 'govt_pt', expect.any(String), 'deed.pdf', 11, 'Partnership Deed', 7);
            expect(setFieldValue).toHaveBeenCalledWith('documents.11', { docUrl: 'https://cdn/new.pdf', fileName: 'deed.pdf' });
            expect(mockDispatch).toHaveBeenCalledWith(toast('Document uploaded successfully.', 'success'));
            expect(result.current.isUploadingDocument).toEqual({ '11': false });
        });

        it('clears the slot and shows an error when the upload fails', async () => {
            (uploadPtDocumentApi as Mock).mockResolvedValue(null);
            const { result } = setup();

            act(() => {
                result.current.handleDocumentFileSelect(vendorDocuments[0])(pdf);
            });

            await waitFor(() => expect(setFieldValue).toHaveBeenCalledWith('documents.11', null));
            expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload the document. Please try again.', 'error'));
        });

        it('shows an error without uploading when the service has no access key', async () => {
            const { result } = setup({ selectedService: { ...mockService, accessKey: '' } });

            act(() => {
                result.current.handleDocumentFileSelect(vendorDocuments[0])(pdf);
            });

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload the document. Please try again.', 'error'))
            );
            expect(uploadPtDocumentApi).not.toHaveBeenCalled();
        });

        it('removes a document by key', () => {
            setup().result.current.handleDocumentRemove('12');
            expect(setFieldValue).toHaveBeenCalledWith('documents.12', null);
        });
    });

    describe('handleSubmitFiling', () => {
        it('does nothing without an access key', async () => {
            const { result } = setup({ selectedService: { ...mockService, accessKey: '' } });

            await act(() => result.current.handleSubmitFiling());

            expect(validateForm).not.toHaveBeenCalled();
            expect(submitPtFilingApi).not.toHaveBeenCalled();
        });

        it('reports errors instead of filing when invalid', async () => {
            validateForm.mockResolvedValue({ filingConfirmed: 'Please confirm' });
            const { result } = setup({ currentStep: 2 });

            await act(() => result.current.handleSubmitFiling());

            expect(setErrors).toHaveBeenCalledWith({ filingConfirmed: 'Please confirm' });
            expect(submitPtFilingApi).not.toHaveBeenCalled();
        });

        it('files with business context and navigates to tracking on success', async () => {
            const { result } = setup({ currentStep: 2 });

            await act(() => result.current.handleSubmitFiling());

            expect(submitPtFilingApi).toHaveBeenCalledWith(
                1,
                'corporate',
                'govt_pt',
                { ...values, businessName: 'Acme & Co', entityType: 'Partnership' },
                7
            );
            expect(mockDispatch).toHaveBeenCalledWith(toast('Professional Tax application submitted successfully.', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                state: {
                    application: expect.objectContaining({
                        id: 99,
                        applicationId: 500,
                        engagementId: 'ENG-1',
                        status: 'COMPLETED',
                        paymentStatus: 'COMPLETED',
                        serviceName: 'Professional Tax Registration',
                        serviceId: 31,
                        legalBusinessName: 'Acme & Co',
                    }),
                },
            });
            expect(result.current.isSubmittingFiling).toBe(false);
        });

        it('shows an error and stays put when filing fails', async () => {
            (submitPtFilingApi as Mock).mockResolvedValue(null);
            const { result } = setup({ currentStep: 2 });

            await act(() => result.current.handleSubmitFiling());

            expect(mockDispatch).toHaveBeenCalledWith(
                toast('Unable to submit the Professional Tax application. Please try again.', 'error')
            );
            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });
});
