import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { VendorDirector, submitGovernmentServiceApplicationApi, submitTrademarkFilingApi } from '../../apis';
import { updateUdyamBankAccountApi } from '../../apis/udyam';
import useUdyamFormActions from '../../hooks/useUdyamFormActions';
import { UdyamValues } from '../../types';
import { EMPTY_UDYAM_VALUES } from '../../utils/udyamForm';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    submitTrademarkFilingApi: vi.fn(),
}));

vi.mock('../../apis/udyam', () => ({
    updateUdyamBankAccountApi: vi.fn(),
}));

const setFieldValue = vi.fn();
const validateForm = vi.fn();
const setTouched = vi.fn();
const setErrors = vi.fn();
const setCurrentStep = vi.fn();
const onFiled = vi.fn();

const values: UdyamValues = {
    ...EMPTY_UDYAM_VALUES,
    companyName: 'Acme Pvt Ltd',
    nicCodes: [
        { activity: 'A', nic2: '1', nic4: '2', nic5: '3' },
        { activity: 'B', nic2: '4', nic4: '5', nic5: '6' },
    ],
    bank: { accountName: 'Acme', accountType: 'SAVINGS', bankName: 'HDFC', bankAccountNumber: '123456789', ifscCode: 'HDFC0001234' },
};

const directors: VendorDirector[] = [
    { people_id: 'P-1', salutation: 'mr', first_name: 'John', middle_name: 'K', last_name: 'Doe', dob: '1990-01-01', aadhaar: '1234 5678 9012' },
    { people_id: 'P-2', fullname: 'Mrs. Asha Rao' },
];

const toast = (description: string, variant: string) => ({ type: 'api/showToast', payload: { description, variant } });

type Params = Parameters<typeof useUdyamFormActions>[0];

const setup = (overrides: Partial<Params> = {}) =>
    renderHook(() =>
        useUdyamFormActions({
            values,
            setFieldValue,
            validateForm,
            setTouched,
            setErrors,
            userId: 1,
            role: 'corporate',
            accessKey: 'govt_udyam',
            applicationRowId: 7,
            currentStep: 0,
            setCurrentStep,
            directors,
            askForBank: false,
            onFiled,
            ...overrides,
        })
    );

describe('useUdyamFormActions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        validateForm.mockResolvedValue({});
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({ id: 7 });
        (submitTrademarkFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
        (updateUdyamBankAccountApi as Mock).mockResolvedValue(true);
    });

    it('sanitises the Aadhaar name as it is typed', () => {
        setup().result.current.handleNameChange('  Jo3hn   Doe');
        expect(setFieldValue).toHaveBeenCalledWith('nameAsPerAadhaar', 'John Doe');
    });

    describe('handleContinue when invalid', () => {
        const errors = { companyName: 'Required' };

        beforeEach(() => validateForm.mockResolvedValue(errors));

        it('touches Form 1 fields plus every bank key and shows the check-A toast', async () => {
            const { result } = setup();

            await act(() => result.current.handleContinue());

            const touched = setTouched.mock.calls[0][0];
            expect(touched.companyName).toBe(true);
            expect(touched.bank).toEqual({ accountName: true, accountType: true, bankName: true, bankAccountNumber: true, ifscCode: true });
            expect(setErrors).toHaveBeenCalledWith(errors);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Please fill the business information.', 'error'));
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('touches both address blocks on Form 2', async () => {
            const { result } = setup({ currentStep: 1 });

            await act(() => result.current.handleContinue());

            const touched = setTouched.mock.calls[0][0];
            expect(touched.unitName).toBe(true);
            expect(touched.businessAddress).toEqual(expect.objectContaining({ block: true, pinCode: true }));
            expect(touched.unitAddress).toEqual(touched.businessAddress);
        });

        it('touches every NIC row on Form 3', async () => {
            const { result } = setup({ currentStep: 2 });

            await act(() => result.current.handleContinue());

            const touched = setTouched.mock.calls[0][0];
            expect(touched.majorActivity).toBe(true);
            expect(touched.nicCodes).toEqual([
                { activity: true, nic2: true, nic4: true, nic5: true },
                { activity: true, nic2: true, nic4: true, nic5: true },
            ]);
        });
    });

    describe('handleContinue when valid', () => {
        it('saves the draft with the next step and advances', async () => {
            const { result } = setup({ currentStep: 1 });

            await act(() => result.current.handleContinue());

            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_udyam',
                applicationId: 7,
                formData: { udyamForm: values, udyamCurrentStep: 2 },
            });
            expect(updateUdyamBankAccountApi).not.toHaveBeenCalled();
            expect(setCurrentStep).toHaveBeenCalledWith(2);
            expect(result.current.isSaving).toBe(false);
        });

        it('writes the typed bank record first when the business has none', async () => {
            const { result } = setup({ askForBank: true });

            await act(() => result.current.handleContinue());

            expect(updateUdyamBankAccountApi).toHaveBeenCalledWith(1, 'corporate', {
                vendorCatalogId: 'govt_udyam',
                applicationRowId: 7,
                bank: values.bank,
            });
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });

        it('only writes the bank record from Form 1', async () => {
            const { result } = setup({ askForBank: true, currentStep: 2 });

            await act(() => result.current.handleContinue());

            expect(updateUdyamBankAccountApi).not.toHaveBeenCalled();
        });

        it('stays put without saving when the bank update fails', async () => {
            (updateUdyamBankAccountApi as Mock).mockResolvedValue(false);
            const { result } = setup({ askForBank: true });

            await act(() => result.current.handleContinue());

            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
            expect(result.current.isSaving).toBe(false);
        });

        it('shows an error and stays put when saving fails', async () => {
            (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
            const { result } = setup();

            await act(() => result.current.handleContinue());

            expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to save the application. Please try again.', 'error'));
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('never steps past the preview', async () => {
            const { result } = setup({ currentStep: 3 });

            await act(() => result.current.handleContinue());

            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData.udyamCurrentStep).toBe(3);
            expect(setCurrentStep).toHaveBeenCalledWith(3);
        });
    });

    describe('authorised person', () => {
        it('fills the name without salutation, Aadhaar name, DOB, matched salutation and Aadhaar', () => {
            setup().result.current.handlePersonChange('P-1');

            expect(setFieldValue).toHaveBeenCalledWith('authorisedPersonId', 'P-1');
            expect(setFieldValue).toHaveBeenCalledWith('authorisedPerson', 'John K Doe');
            expect(setFieldValue).toHaveBeenCalledWith('nameAsPerAadhaar', 'John K Doe');
            expect(setFieldValue).toHaveBeenCalledWith('authorisedPersonDob', '1990-01-01');
            expect(setFieldValue).toHaveBeenCalledWith('salutation', 'Mr.');
            expect(setFieldValue).toHaveBeenCalledWith('aadhaarNumber', '123456789012');
        });

        it('falls back to the full name and leaves salutation and Aadhaar alone when absent', () => {
            setup().result.current.handlePersonChange('P-2');

            expect(setFieldValue).toHaveBeenCalledWith('authorisedPerson', 'Asha Rao');
            expect(setFieldValue).toHaveBeenCalledWith('authorisedPersonDob', '');
            expect(setFieldValue).not.toHaveBeenCalledWith('salutation', expect.anything());
            expect(setFieldValue).not.toHaveBeenCalledWith('aadhaarNumber', expect.anything());
        });

        it('ignores an unknown person id', () => {
            setup().result.current.handlePersonChange('missing');
            expect(setFieldValue).not.toHaveBeenCalled();
        });

        it('applies a just-added person by the id the vendor returned', () => {
            setup().result.current.applyDirector({ first_name: 'Ravi' }, 'P-9');
            expect(setFieldValue).toHaveBeenCalledWith('authorisedPersonId', 'P-9');
            expect(setFieldValue).toHaveBeenCalledWith('authorisedPerson', 'Ravi');
        });
    });

    describe('handleSubmitFiling', () => {
        it('saves the final draft, files, and hands back the filed id and company name', async () => {
            const { result } = setup({ currentStep: 3 });

            await act(() => result.current.handleSubmitFiling());

            expect((submitGovernmentServiceApplicationApi as Mock).mock.calls[0][0].formData).toEqual({
                udyamForm: values,
                udyamCurrentStep: 3,
            });
            expect(submitTrademarkFilingApi).toHaveBeenCalledWith(1, 'corporate', 'govt_udyam', { udyamForm: values }, 7);
            expect(mockDispatch).toHaveBeenCalledWith(toast('Your application has been filed successfully.', 'success'));
            expect(onFiled).toHaveBeenCalledWith(99, 'Acme Pvt Ltd');
            expect(result.current.isSaving).toBe(false);
        });

        it('does not file when the final save fails', async () => {
            (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue(null);
            const { result } = setup({ currentStep: 3 });

            await act(() => result.current.handleSubmitFiling());

            expect(mockDispatch).toHaveBeenCalledWith(toast('Unable to save the application. Please try again.', 'error'));
            expect(submitTrademarkFilingApi).not.toHaveBeenCalled();
            expect(result.current.isSaving).toBe(false);
        });

        it('stays quiet when filing fails (the interceptor toasts)', async () => {
            (submitTrademarkFilingApi as Mock).mockResolvedValue(null);
            const { result } = setup({ currentStep: 3 });

            await act(() => result.current.handleSubmitFiling());

            expect(onFiled).not.toHaveBeenCalled();
            expect(mockDispatch).not.toHaveBeenCalled();
            expect(result.current.isSaving).toBe(false);
        });
    });
});
