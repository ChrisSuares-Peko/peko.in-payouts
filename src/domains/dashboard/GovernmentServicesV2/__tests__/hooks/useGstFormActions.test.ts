import { act, renderHook, waitFor } from '@testing-library/react';
import { RcFile } from 'antd/es/upload';
import { afterEach, beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { getStates } from '@domains/dashboard/profile/api/general';
import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import {
    gstJurisdictionLookupApi,
    searchHsnCodeApi,
    submitGovernmentServiceApplicationApi,
    submitGstFilingApi,
    uploadGstDocumentApi,
} from '../../apis';
import useGstFormActions from '../../hooks/useGstFormActions';
import { GstApplicationValues, Service } from '../../types';
import { EMPTY_GST_VALUES } from '../../utils/gstForm';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('@domains/dashboard/profile/api/general', () => ({
    getStates: vi.fn(),
}));

vi.mock('../../apis', () => ({
    gstJurisdictionLookupApi: vi.fn(),
    searchHsnCodeApi: vi.fn(),
    submitGovernmentServiceApplicationApi: vi.fn(),
    submitGstFilingApi: vi.fn(),
    uploadGstDocumentApi: vi.fn(),
}));

const mockDispatch = vi.fn();
const mockNavigate = vi.fn();
const setFieldValue = vi.fn();
const validateForm = vi.fn();
const setTouched = vi.fn();
const setErrors = vi.fn();
const setCurrentStep = vi.fn();

const mockService: Service = {
    id: 10,
    serviceId: 79,
    name: 'GST Registration',
    slug: 'gst-registration',
    accessKey: 'govt_gst_registration',
    description: 'Register for GST',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 2000,
    govtFee: 'Free',
};

const filledValues: GstApplicationValues = {
    ...EMPTY_GST_VALUES,
    businessName: 'Peko Pvt Ltd',
    hsnItems: [{ code: '1001', description: 'Wheat' }],
};

const STATES = [{ label: 'Karnataka', value: 'Karnataka' }];

const jurisdiction = {
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    place: 'MG Road',
    circle: [{ label: 'Circle 1', value: 'C1' }],
    commissionerate: [{ label: 'Comm 1', value: 'CM1' }],
    division: [
        { label: 'Div 1', value: 'D1' },
        { label: 'Div 2', value: 'D2' },
    ],
    range: [{ label: 'Range 1', value: 'R1' }],
};

const renderActions = (overrides: Partial<Parameters<typeof useGstFormActions>[0]> = {}) =>
    renderHook(() =>
        useGstFormActions({
            values: filledValues,
            setFieldValue,
            validateForm,
            setTouched,
            setErrors,
            userId: 1,
            role: 'corporate',
            selectedService: mockService,
            applicationRowId: 7,
            applicationNumber: 'APP-555',
            engagementId: 'ENG-1',
            currentStep: 0,
            setCurrentStep,
            navigate: mockNavigate,
            ...overrides,
        })
    );

// FileReader stub that "reads" synchronously with a fixed data URL.
class MockFileReader {
    result: string | null = 'data:application/pdf;base64,QUJD';

    onload: (() => void | Promise<void>) | null = null;

    readAsDataURL() {
        this.onload?.();
    }
}

const pdfFile = { name: 'bill.pdf', type: 'application/pdf' } as RcFile;

const toast = (description: string, variant: string) => ({
    type: 'api/showToast',
    payload: { description, variant },
});

describe('useGstFormActions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
        (getStates as Mock).mockResolvedValue({ states: STATES });
        validateForm.mockResolvedValue({});
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('loads the state options on mount', async () => {
        const { result } = renderActions();

        await waitFor(() => expect(result.current.statesOptions).toEqual(STATES));
        expect(getStates).toHaveBeenCalledTimes(1);
    });

    it('keeps the state options empty when getStates returns nothing', async () => {
        (getStates as Mock).mockResolvedValue(null);
        const { result } = renderActions();

        await waitFor(() => expect(getStates).toHaveBeenCalled());
        expect(result.current.statesOptions).toEqual([]);
    });

    describe('handlePincodeChange', () => {
        it('clears jurisdiction and location fields without a lookup for a partial pincode', async () => {
            const { result } = renderActions();

            await act(() => result.current.handlePincodeChange('5600'));

            expect(gstJurisdictionLookupApi).not.toHaveBeenCalled();
            [
                'circle',
                'circleId',
                'commissionerate',
                'commissionerateId',
                'division',
                'divisionId',
                'range',
                'rangeId',
                'district',
                'city',
                'place',
            ].forEach((field) => expect(setFieldValue).toHaveBeenCalledWith(field, ''));
            expect(result.current.circleOptions).toEqual([]);
        });

        it('populates options and auto-selects single-option fields', async () => {
            (gstJurisdictionLookupApi as Mock).mockResolvedValue(jurisdiction);
            const { result } = renderActions();

            await act(() => result.current.handlePincodeChange('560001'));

            expect(gstJurisdictionLookupApi).toHaveBeenCalledWith(1, 'corporate', '560001');
            expect(setFieldValue).toHaveBeenCalledWith('district', 'Bengaluru Urban');
            expect(setFieldValue).toHaveBeenCalledWith('city', 'Bengaluru');
            expect(setFieldValue).toHaveBeenCalledWith('place', 'MG Road');
            expect(setFieldValue).toHaveBeenCalledWith('circleId', 'C1');
            expect(setFieldValue).toHaveBeenCalledWith('circle', 'Circle 1');
            expect(setFieldValue).toHaveBeenCalledWith('commissionerateId', 'CM1');
            expect(setFieldValue).toHaveBeenCalledWith('rangeId', 'R1');
            expect(setFieldValue).not.toHaveBeenCalledWith('divisionId', 'D1');
            expect(result.current.circleOptions).toEqual(jurisdiction.circle);
            expect(result.current.commissionerateOptions).toEqual(jurisdiction.commissionerate);
            expect(result.current.divisionOptions).toEqual(jurisdiction.division);
            expect(result.current.rangeOptions).toEqual(jurisdiction.range);
            expect(result.current.isLookingUpJurisdiction).toBe(false);
        });

        it('falls back to empty strings for missing location fields', async () => {
            (gstJurisdictionLookupApi as Mock).mockResolvedValue({
                ...jurisdiction,
                district: undefined,
                city: undefined,
                place: undefined,
            });
            const { result } = renderActions();

            await act(() => result.current.handlePincodeChange('560001'));

            expect(setFieldValue).toHaveBeenLastCalledWith('range', 'Range 1');
            expect(setFieldValue.mock.calls.filter(([f]) => f === 'district').every(([, v]) => v === '')).toBe(true);
        });

        it('shows an error toast when the lookup fails', async () => {
            (gstJurisdictionLookupApi as Mock).mockResolvedValue(null);
            const { result } = renderActions();

            await act(() => result.current.handlePincodeChange('560001'));

            expect(mockDispatch).toHaveBeenCalledWith(
                toast(
                    'Could not find GST jurisdiction details for this pincode. Please check it and try again.',
                    'error'
                )
            );
            expect(result.current.circleOptions).toEqual([]);
        });

        it('ignores a stale response once a newer pincode has been looked up', async () => {
            let resolveFirst: (value: unknown) => void = () => {};
            (gstJurisdictionLookupApi as Mock)
                .mockImplementationOnce(
                    () =>
                        new Promise((resolve) => {
                            resolveFirst = resolve;
                        })
                )
                .mockResolvedValueOnce(null);
            const { result } = renderActions();

            let first: Promise<void> = Promise.resolve();
            act(() => {
                first = result.current.handlePincodeChange('560001');
            });
            await act(() => result.current.handlePincodeChange('560002'));
            mockDispatch.mockClear();
            await act(async () => {
                resolveFirst(jurisdiction);
                await first;
            });

            expect(setFieldValue).not.toHaveBeenCalledWith('district', 'Bengaluru Urban');
            expect(result.current.circleOptions).toEqual([]);
        });
    });

    describe('handleNext', () => {
        it('marks every field touched and stops when validation fails', async () => {
            const errors = { applicantType: 'Applicant Type is required' };
            validateForm.mockResolvedValue(errors);
            const { result } = renderActions();

            await act(() => result.current.handleNext());

            const touched = setTouched.mock.calls[0][0];
            expect(Object.keys(touched)).toEqual(Object.keys(EMPTY_GST_VALUES));
            expect(Object.values(touched).every(Boolean)).toBe(true);
            expect(setTouched.mock.calls[0][1]).toBe(false);
            expect(setErrors).toHaveBeenCalledWith(errors);
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft with the next step and advances', async () => {
            const { result } = renderActions({ currentStep: 1 });

            await act(() => result.current.handleNext());

            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_gst_registration',
                applicationId: 7,
                formData: { gstForm: filledValues, currentStep: 2 },
            });
            expect(setCurrentStep).toHaveBeenCalledWith(2);
        });

        it('advances without saving when there is no application row', async () => {
            const { result } = renderActions({ applicationRowId: null });

            await act(() => result.current.handleNext());

            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });
    });

    describe('HSN search', () => {
        it('debounces the search and stores the results', async () => {
            const results = [{ code: '1002', description: 'Rye', display: 'HSN - 1002 - Rye' }];
            (searchHsnCodeApi as Mock).mockResolvedValue(results);
            const { result } = renderActions();

            act(() => {
                result.current.handleHsnSearch('ry');
                result.current.handleHsnSearch('rye');
            });
            expect(result.current.isSearchingHsn).toBe(true);

            await waitFor(() => expect(result.current.hsnSearchResults).toEqual(results), { timeout: 2000 });
            expect(searchHsnCodeApi).toHaveBeenCalledTimes(1);
            expect(searchHsnCodeApi).toHaveBeenCalledWith(1, 'corporate', 'rye');
            expect(result.current.isSearchingHsn).toBe(false);
        });

        it('clears results for a blank search without calling the API', async () => {
            const { result } = renderActions();

            act(() => result.current.handleHsnSearch('   '));

            await waitFor(() => expect(result.current.isSearchingHsn).toBe(false), { timeout: 2000 });
            expect(searchHsnCodeApi).not.toHaveBeenCalled();
            expect(result.current.hsnSearchResults).toEqual([]);
        });

        it('exposes the selected codes from hsnItems', () => {
            const { result } = renderActions();

            expect(result.current.hsnSelectedCodes).toEqual(['1001']);
        });

        it('maps selected codes to items using search results and existing items', async () => {
            (searchHsnCodeApi as Mock).mockResolvedValue([
                { code: '1002', description: 'Rye', display: 'HSN - 1002 - Rye' },
            ]);
            const { result } = renderActions();
            act(() => result.current.handleHsnSearch('rye'));
            await waitFor(() => expect(result.current.hsnSearchResults).toHaveLength(1), { timeout: 2000 });

            act(() => result.current.handleHsnSelectionChange(['1001', '1002', '9999']));

            expect(setFieldValue).toHaveBeenCalledWith('hsnItems', [
                { code: '1001', description: 'Wheat' },
                { code: '1002', description: 'Rye' },
                { code: '9999', description: '' },
            ]);
        });

        it('rejects more than 5 codes with an info toast', () => {
            const { result } = renderActions();

            act(() => result.current.handleHsnSelectionChange(['1', '2', '3', '4', '5', '6']));

            expect(setFieldValue).not.toHaveBeenCalled();
            expect(mockDispatch).toHaveBeenCalledWith(toast('You can select up to 5 HSN codes.', 'info'));
        });
    });

    describe('documents', () => {
        it('starts with no document uploading', () => {
            const { result } = renderActions();

            expect(Object.values(result.current.isUploadingDocument).every((v) => v === false)).toBe(true);
            expect(Object.keys(result.current.isUploadingDocument)).toHaveLength(7);
        });

        it('rejects disallowed file types without reading them', () => {
            vi.stubGlobal('FileReader', MockFileReader);
            const readSpy = vi.spyOn(MockFileReader.prototype, 'readAsDataURL');
            const { result } = renderActions();

            const returned = result.current.handleDocumentFileSelect(
                'electricityBill',
                'Electricity Bill'
            )({ name: 'a.txt', type: 'text/plain' } as RcFile);

            expect(returned).toBe(false);
            expect(readSpy).not.toHaveBeenCalled();
            readSpy.mockRestore();
        });

        it('uploads the document and stores it on success', async () => {
            vi.stubGlobal('FileReader', MockFileReader);
            (uploadGstDocumentApi as Mock).mockResolvedValue({ docUrl: 'https://x/bill.pdf' });
            const { result } = renderActions();

            let returned: boolean | undefined;
            act(() => {
                returned = result.current.handleDocumentFileSelect('electricityBill', 'Electricity Bill')(pdfFile);
            });

            expect(returned).toBe(false);
            await waitFor(() =>
                expect(setFieldValue).toHaveBeenCalledWith('documents.electricityBill', {
                    docUrl: 'https://x/bill.pdf',
                    fileName: 'bill.pdf',
                })
            );
            expect(uploadGstDocumentApi).toHaveBeenCalledWith(
                1,
                'corporate',
                'govt_gst_registration',
                'QUJD',
                'bill.pdf',
                'Electricity Bill',
                7
            );
            expect(mockDispatch).toHaveBeenCalledWith(toast('Document uploaded successfully.', 'success'));
            expect(result.current.isUploadingDocument.electricityBill).toBe(false);
        });

        it('clears the document and shows an error toast when the upload fails', async () => {
            vi.stubGlobal('FileReader', MockFileReader);
            (uploadGstDocumentApi as Mock).mockResolvedValue(null);
            const { result } = renderActions();

            act(() => {
                result.current.handleDocumentFileSelect('telephoneBill', 'Telephone Bill')(pdfFile);
            });

            await waitFor(() => expect(setFieldValue).toHaveBeenCalledWith('documents.telephoneBill', null));
            expect(mockDispatch).toHaveBeenCalledWith(
                toast('Unable to upload the document. Please try again.', 'error')
            );
        });

        it('shows an error toast without uploading when the service has no access key', async () => {
            vi.stubGlobal('FileReader', MockFileReader);
            const { result } = renderActions({ selectedService: { ...mockService, accessKey: '' } });

            act(() => {
                result.current.handleDocumentFileSelect('telephoneBill', 'Telephone Bill')(pdfFile);
            });

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(
                    toast('Unable to upload the document. Please try again.', 'error')
                )
            );
            expect(uploadGstDocumentApi).not.toHaveBeenCalled();
        });

        it('removes a document', () => {
            const { result } = renderActions();

            act(() => result.current.handleDocumentRemove('partnershipDeed'));

            expect(setFieldValue).toHaveBeenCalledWith('documents.partnershipDeed', null);
        });
    });

    describe('handleSubmitFiling', () => {
        it('does nothing without a service access key', async () => {
            const { result } = renderActions({ selectedService: { ...mockService, accessKey: '' } });

            await act(() => result.current.handleSubmitFiling());

            expect(validateForm).not.toHaveBeenCalled();
            expect(submitGstFilingApi).not.toHaveBeenCalled();
        });

        it('stops on validation errors', async () => {
            const errors = { filingConfirmed: 'Please confirm the details before submitting' };
            validateForm.mockResolvedValue(errors);
            const { result } = renderActions({ currentStep: 4 });

            await act(() => result.current.handleSubmitFiling());

            expect(setTouched).toHaveBeenCalledWith(expect.objectContaining({ filingConfirmed: true }), false);
            expect(setErrors).toHaveBeenCalledWith(errors);
            expect(submitGstFilingApi).not.toHaveBeenCalled();
        });

        it('shows an error toast when the filing fails', async () => {
            (submitGstFilingApi as Mock).mockResolvedValue(null);
            const { result } = renderActions({ currentStep: 4 });

            await act(() => result.current.handleSubmitFiling());

            expect(submitGstFilingApi).toHaveBeenCalledWith(
                1,
                'corporate',
                'govt_gst_registration',
                filledValues,
                7
            );
            expect(mockDispatch).toHaveBeenCalledWith(
                toast('Unable to submit the GST application. Please try again.', 'error')
            );
            expect(mockNavigate).not.toHaveBeenCalled();
            expect(result.current.isSubmittingFiling).toBe(false);
        });

        it('submits, toasts success and navigates to tracking with the application', async () => {
            (submitGstFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
            const { result } = renderActions({ currentStep: 4 });

            await act(() => result.current.handleSubmitFiling());

            expect(mockDispatch).toHaveBeenCalledWith(toast('GST application submitted successfully.', 'success'));
            expect(mockNavigate).toHaveBeenCalledWith(
                `${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`,
                {
                    state: {
                        application: {
                            id: 99,
                            applicationId: 'APP-555',
                            engagementId: 'ENG-1',
                            status: 'COMPLETED',
                            paymentStatus: 'COMPLETED',
                            createdOn: expect.any(String),
                            serviceName: 'GST Registration',
                            serviceId: 79,
                            legalBusinessName: 'Peko Pvt Ltd',
                        },
                    },
                }
            );
        });
    });
});
