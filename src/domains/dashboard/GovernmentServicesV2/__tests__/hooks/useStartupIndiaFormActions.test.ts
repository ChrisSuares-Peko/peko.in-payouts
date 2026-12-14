import { act, renderHook, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { VendorBusiness, VendorDirector, VendorServiceDocument, submitGovernmentServiceApplicationApi, uploadVendorServiceDocumentApi } from '../../apis';
import { submitStartupIndiaFilingApi } from '../../apis/startupIndia';
import { StartupIndiaApplicationData } from '../../hooks/useStartupIndiaApplicationData';
import useStartupIndiaFormActions from '../../hooks/useStartupIndiaFormActions';
import { StartupIndiaPeopleDocuments } from '../../hooks/useStartupIndiaPeopleDocuments';
import { Service } from '../../types';
import { StartupIndiaFormValues } from '../../types/startupIndia';
import { EMPTY_STARTUP_INDIA_VALUES } from '../../utils/startupIndiaForm';

const mockDispatch = vi.fn();

vi.mock('formik', () => ({ useFormikContext: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    uploadVendorServiceDocumentApi: vi.fn(),
}));

vi.mock('../../apis/startupIndia', () => ({
    submitStartupIndiaFilingApi: vi.fn(),
}));

const mockService = {
    id: 50,
    serviceId: 500,
    name: 'Startup India',
    accessKey: 'govt_startup_india',
} as Service;

const directors: VendorDirector[] = [
    { people_id: 'P-1', salutation: 'Mr.', first_name: 'John', last_name: 'Doe', relationship: 'Director' },
    { people_id: 'P-2', first_name: 'Will', relationship: 'Witness' },
    { people_id: 'P-3', salutation: 'Sir', first_name: 'Asha', relationship: 'Director and Shareholder' },
];

const vendorDocuments = [
    { doc_name: 'Certificate of Incorporation', document_Nid: 21 },
    { doc_name: 'Pitch Deck', document_Nid: 22 },
] as VendorServiceDocument[];

const values: StartupIndiaFormValues = {
    ...EMPTY_STARTUP_INDIA_VALUES,
    businessApplicationId: '11',
    entityType: 'Private Limited Company',
    authorizedPerson: 'John Doe',
};

const formik = {
    values,
    setFieldValue: vi.fn(),
    validateForm: vi.fn(),
    setTouched: vi.fn(),
    setErrors: vi.fn(),
};

const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

const makeData = (overrides: Partial<StartupIndiaApplicationData> = {}) =>
    ({
        userId: 1,
        role: 'corporate',
        selectedService: mockService,
        applicationRowId: 7,
        gid: 'GID-1',
        engagementId: 'ENG-1',
        businessName: 'Acme Pvt Ltd',
        currentStep: 0,
        setCurrentStep: vi.fn(),
        directors,
        vendorDocuments,
        uploadedDocuments: {},
        setUploadedDocuments: vi.fn(),
        setBusinessName: vi.fn(),
        loadDirectors: vi.fn(),
        addDirector: vi.fn().mockResolvedValue({ peopleId: 'P-9' }),
        navigate: vi.fn(),
        ...overrides,
    }) as unknown as StartupIndiaApplicationData;

const peopleDocuments = { checkUploaded: vi.fn() } as unknown as StartupIndiaPeopleDocuments;

const setup = (data = makeData(), formValues: StartupIndiaFormValues = values) => {
    (useFormikContext as Mock).mockReturnValue({ ...formik, values: formValues });
    return renderHook(() => useStartupIndiaFormActions(data, peopleDocuments));
};

describe('useStartupIndiaFormActions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        formik.validateForm.mockResolvedValue({});
        (peopleDocuments.checkUploaded as Mock).mockReturnValue(true);
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (uploadVendorServiceDocumentApi as Mock).mockResolvedValue({ fileUrl: 'https://cdn/coi.pdf' });
        (submitStartupIndiaFilingApi as Mock).mockResolvedValue({ applicationId: 99, message: 'Filed!' });
    });

    describe('onSelectBusiness', () => {
        it('sets the entity type, clears the person and loads directors', () => {
            const data = makeData();
            const { result } = setup(data);

            result.current.onSelectBusiness({ application_id: 12, business_name: 'Beta LLP', constitution: 'LLP' } as VendorBusiness);

            expect(formik.setFieldValue).toHaveBeenCalledWith('entityType', 'LLP');
            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPersonId', '');
            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPerson', '');
            expect(data.setBusinessName).toHaveBeenCalledWith('Beta LLP');
            expect(data.loadDirectors).toHaveBeenCalledWith(12);
        });

        it('ignores an unknown business', () => {
            const { result } = setup();
            result.current.onSelectBusiness(undefined);
            expect(formik.setFieldValue).not.toHaveBeenCalled();
        });
    });

    describe('onSelectDirector', () => {
        it('selects the person and a known salutation', () => {
            const { result } = setup();

            result.current.onSelectDirector('P-1');

            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPersonId', 'P-1');
            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'John Doe');
            expect(formik.setFieldValue).toHaveBeenCalledWith('salutation', 'Mr.');
        });

        it('ignores a salutation outside the options', () => {
            const { result } = setup();

            result.current.onSelectDirector('P-3');

            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Asha');
            expect(formik.setFieldValue).not.toHaveBeenCalledWith('salutation', expect.anything());
        });

        it('clears the person and explains when the role is blocked', () => {
            const { result } = setup();

            result.current.onSelectDirector('P-2');

            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPersonId', '');
            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPerson', '');
            expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to choose witness as an authorized person', 'error'));
        });
    });

    describe('handleSaveDirector', () => {
        it('warns when no business is selected', async () => {
            const data = makeData();
            const { result } = setup(data, { ...values, businessApplicationId: '' });

            await act(() => result.current.handleSaveDirector({ first_name: 'Ravi' }));

            expect(mockDispatch).toHaveBeenCalledWith(toast('Please select a business first.', 'warning'));
            expect(data.addDirector).not.toHaveBeenCalled();
        });

        it('adds the director, closes the modal and selects them', async () => {
            const data = makeData();
            const { result } = setup(data);
            act(() => result.current.setIsDirectorModalOpen(true));

            await act(() => result.current.handleSaveDirector({ first_name: 'Ravi', relationship: 'Director' }));

            expect(data.addDirector).toHaveBeenCalledWith({ first_name: 'Ravi', relationship: 'Director' }, 'GID-1', '11');
            expect(mockDispatch).toHaveBeenCalledWith(toast('Director added successfully.', 'success'));
            expect(result.current.isDirectorModalOpen).toBe(false);
            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPersonId', 'P-9');
            expect(formik.setFieldValue).toHaveBeenCalledWith('authorizedPerson', 'Ravi');
        });

        it('adds but does not select a director with a blocked role', async () => {
            const { result } = setup();

            await act(() => result.current.handleSaveDirector({ first_name: 'Nina', relationship: 'Nominee' }));

            expect(mockDispatch).toHaveBeenCalledWith(toast('Director added successfully.', 'success'));
            expect(formik.setFieldValue).not.toHaveBeenCalled();
        });

        it('shows an error when saving fails', async () => {
            const { result } = setup(makeData({ addDirector: vi.fn().mockResolvedValue(null) }));

            await act(() => result.current.handleSaveDirector({ first_name: 'Ravi' }));

            expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to add the director. Please try again.', 'error'));
        });
    });

    describe('handleFileSelect', () => {
        const file = new File(['%PDF'], 'coi.pdf', { type: 'application/pdf' });

        it('uploads the document and records it', async () => {
            const data = makeData();
            const { result } = setup(data);

            act(() => result.current.handleFileSelect(vendorDocuments[0], file));

            await waitFor(() => expect(data.setUploadedDocuments).toHaveBeenCalled());
            expect(uploadVendorServiceDocumentApi).toHaveBeenCalledWith(
                1,
                'corporate',
                'govt_startup_india',
                7,
                21,
                'Certificate of Incorporation',
                expect.any(String),
                'coi.pdf'
            );
            const updater = (data.setUploadedDocuments as Mock).mock.calls[0][0];
            expect(updater({ '22': { fileUrl: 'x', fileName: 'x', docName: 'Pitch Deck' } })).toEqual({
                '22': { fileUrl: 'x', fileName: 'x', docName: 'Pitch Deck' },
                '21': { fileUrl: 'https://cdn/coi.pdf', fileName: 'coi.pdf', docName: 'Certificate of Incorporation' },
            });
            expect(mockDispatch).toHaveBeenCalledWith(toast('Certificate of Incorporation uploaded successfully.', 'success'));
            expect(result.current.uploadingDocNids).toEqual({ '21': false });
        });

        it('shows an error when the upload fails', async () => {
            (uploadVendorServiceDocumentApi as Mock).mockResolvedValue(null);
            const data = makeData();
            const { result } = setup(data);

            act(() => result.current.handleFileSelect(vendorDocuments[0], file));

            await waitFor(() =>
                expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to upload Certificate of Incorporation. Please try again.', 'error'))
            );
            expect(data.setUploadedDocuments).not.toHaveBeenCalled();
        });

        it('does nothing without an application row', () => {
            const { result } = setup(makeData({ applicationRowId: null }));
            result.current.handleFileSelect(vendorDocuments[0], file);
            expect(uploadVendorServiceDocumentApi).not.toHaveBeenCalled();
        });
    });

    describe('handleContinue', () => {
        it('saves and advances from Form 1 when valid, without checking documents', async () => {
            const data = makeData();
            const { result } = setup(data);

            await act(() => result.current.handleContinue());

            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_startup_india',
                applicationId: 7,
                formData: { startupIndiaForm: values, currentStep: 1 },
            });
            expect(peopleDocuments.checkUploaded).not.toHaveBeenCalled();
            expect(data.setCurrentStep).toHaveBeenCalledWith(1);
        });

        it('lands on Form 1 when a Form 1 field is invalid, saving the current step', async () => {
            formik.validateForm.mockResolvedValue({ stage: 'Required', whoWeAre: 'Required' });
            const data = makeData({ currentStep: 1 });
            const { result } = setup(data);

            await act(() => result.current.handleContinue());

            expect(formik.setTouched).toHaveBeenCalledWith(expect.objectContaining({ stage: true, whoWeAre: true }), false);
            expect(formik.setErrors).toHaveBeenCalledWith({ stage: 'Required', whoWeAre: 'Required' });
            expect(data.setCurrentStep).toHaveBeenCalledWith(0);
            expect(data.setCurrentStep).not.toHaveBeenCalledWith(2);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Please fill the business information.', 'error'));
            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.currentStep).toBe(1);
        });

        it('lands on Form 2 when only Form 2 fields are invalid', async () => {
            formik.validateForm.mockResolvedValue({ solution: 'Required' });
            const data = makeData({ currentStep: 2 });
            const { result } = setup(data);

            await act(() => result.current.handleContinue());

            expect(data.setCurrentStep).toHaveBeenCalledWith(1);
        });

        it('flags a missing constitution proof on Form 2', async () => {
            const data = makeData({ currentStep: 1 });
            const { result } = setup(data);

            await act(() => result.current.handleContinue());

            expect(result.current.documentErrors).toEqual({ '21': 'Please upload the Certificate of Incorporation' });
            expect(mockDispatch).toHaveBeenCalledWith(toast('Please upload the missing documents.', 'error'));
            expect(data.setCurrentStep).toHaveBeenCalledWith(1);
            expect(data.setCurrentStep).not.toHaveBeenCalledWith(2);
        });

        it('blocks on missing people documents even when business papers are in', async () => {
            (peopleDocuments.checkUploaded as Mock).mockReturnValue(false);
            const data = makeData({ currentStep: 1, uploadedDocuments: { '21': { fileUrl: 'u', fileName: 'f', docName: 'd' } } });
            const { result } = setup(data);

            await act(() => result.current.handleContinue());

            expect(result.current.documentErrors).toEqual({});
            expect(data.setCurrentStep).not.toHaveBeenCalledWith(2);
        });

        it('advances to review when everything is uploaded', async () => {
            const data = makeData({ currentStep: 1, uploadedDocuments: { '21': { fileUrl: 'u', fileName: 'f', docName: 'd' } } });
            const { result } = setup(data);

            await act(() => result.current.handleContinue());

            expect(data.setCurrentStep).toHaveBeenCalledWith(2);
            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.currentStep).toBe(2);
        });

        it('does not demand a constitution proof from a proprietorship', async () => {
            const data = makeData({ currentStep: 1 });
            const { result } = setup(data, { ...values, entityType: 'Proprietorship' });

            await act(() => result.current.handleContinue());

            expect(data.setCurrentStep).toHaveBeenCalledWith(2);
        });
    });

    describe('handleSubmit', () => {
        const complete = { uploadedDocuments: { '21': { fileUrl: 'u', fileName: 'f', docName: 'd' } }, currentStep: 2 };

        it('does nothing until the review is confirmed', async () => {
            const { result } = setup(makeData(complete));

            await act(() => result.current.handleSubmit());

            expect(formik.validateForm).not.toHaveBeenCalled();
            expect(submitStartupIndiaFilingApi).not.toHaveBeenCalled();
        });

        it('files and opens tracking with the server message', async () => {
            const data = makeData(complete);
            const { result } = setup(data);
            act(() => result.current.setIsReviewConfirmed(true));

            await act(() => result.current.handleSubmit());

            expect(submitStartupIndiaFilingApi).toHaveBeenCalledWith(1, 'corporate', 7, values);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Filed!', 'success'));
            expect(data.navigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
                state: {
                    application: expect.objectContaining({
                        id: 99,
                        applicationId: null,
                        engagementId: 'ENG-1',
                        status: 'COMPLETED',
                        serviceName: 'Startup India',
                        legalBusinessName: 'Acme Pvt Ltd',
                    }),
                },
            });
            expect(result.current.isSubmitting).toBe(false);
        });

        it('falls back to the row id and a default message', async () => {
            (submitStartupIndiaFilingApi as Mock).mockResolvedValue({ message: '' });
            const data = makeData(complete);
            const { result } = setup(data);
            act(() => result.current.setIsReviewConfirmed(true));

            await act(() => result.current.handleSubmit());

            expect(mockDispatch).toHaveBeenCalledWith(toast('Success! Your Application has been filed successfully.', 'success'));
            expect((data.navigate as Mock).mock.calls[0][1].state.application.id).toBe(7);
        });

        it('does not file when the completeness check fails', async () => {
            const { result } = setup(makeData({ currentStep: 2 }));
            act(() => result.current.setIsReviewConfirmed(true));

            await act(() => result.current.handleSubmit());

            expect(submitStartupIndiaFilingApi).not.toHaveBeenCalled();
        });

        it('stays put when filing fails', async () => {
            (submitStartupIndiaFilingApi as Mock).mockResolvedValue(null);
            const data = makeData(complete);
            const { result } = setup(data);
            act(() => result.current.setIsReviewConfirmed(true));

            await act(() => result.current.handleSubmit());

            expect(data.navigate).not.toHaveBeenCalled();
        });
    });

    it('resets the review confirmation when advancing', async () => {
        const { result } = setup(makeData({ currentStep: 1, uploadedDocuments: { '21': { fileUrl: 'u', fileName: 'f', docName: 'd' } } }));
        act(() => result.current.setIsReviewConfirmed(true));

        await act(() => result.current.handleContinue());

        expect(result.current.isReviewConfirmed).toBe(false);
    });
});
