import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import { submitGovernmentServiceApplicationApi, submitTanFilingApi } from '../../apis';
import useTanFormActions from '../../hooks/useTanFormActions';
import { Service, TanFormValues } from '../../types';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
    submitTanFilingApi: vi.fn(),
}));

const mockNavigate = vi.fn();
const validateForm = vi.fn();
const setTouched = vi.fn();
const setErrors = vi.fn();
const setCurrentStep = vi.fn();

const mockService: Service = {
    id: 30,
    serviceId: 300,
    name: 'TAN Registration',
    slug: 'tan-registration',
    accessKey: 'govt_tan',
    description: 'Register for TAN',
    category: 'Registration',
    tab: 'Mandatory',
    duration: '7 days',
    price: 1000,
    govtFee: 0,
};

const values: TanFormValues = { salutation: 'Mr.', authorizedPerson: 'John Doe', dscAvailable: 'No' };
const allPeople = [{ label: 'John Doe', value: 'John Doe' }];
const businessContext = { businessName: 'Peko Pvt Ltd', entityType: 'Private Limited Company', address: '12 MG Road' };

type Params = Parameters<typeof useTanFormActions>[0];

const setup = (overrides: Partial<Params> = {}) =>
    renderHook(() =>
        useTanFormActions({
            values,
            allPeople,
            validateForm,
            setTouched,
            setErrors,
            userId: 1,
            role: 'corporate',
            selectedService: mockService,
            applicationRowId: 7,
            authorizedPersonId: 'P-1',
            businessContext,
            currentStep: 0,
            setCurrentStep,
            navigate: mockNavigate,
            ...overrides,
        })
    );

describe('useTanFormActions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        validateForm.mockResolvedValue({});
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
        (submitTanFilingApi as Mock).mockResolvedValue({ applicationId: 99 });
    });

    describe('handleNext', () => {
        it('touches every field, sets the errors and stays on the step when invalid', async () => {
            const errors = { salutation: 'Please select a salutation' };
            validateForm.mockResolvedValue(errors);
            const { result } = setup();

            await act(() => result.current.handleNext());

            expect(setTouched).toHaveBeenCalledWith({ salutation: true, authorizedPerson: true, dscAvailable: true }, false);
            expect(setErrors).toHaveBeenCalledWith(errors);
            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).not.toHaveBeenCalled();
        });

        it('saves the draft with the next step and advances when valid', async () => {
            const { result } = setup({ currentStep: 1 });

            await act(() => result.current.handleNext());

            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_tan',
                applicationId: 7,
                formData: { tanForm: values, tanPeople: allPeople, businessContext, currentStep: 2 },
            });
            expect(setCurrentStep).toHaveBeenCalledWith(2);
        });

        it('advances without saving when there is no application row', async () => {
            const { result } = setup({ applicationRowId: null });

            await act(() => result.current.handleNext());

            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(setCurrentStep).toHaveBeenCalledWith(1);
        });
    });

    describe('handleSubmit', () => {
        it('does nothing without an application row', async () => {
            const { result } = setup({ applicationRowId: null });

            await act(() => result.current.handleSubmit());

            expect(submitTanFilingApi).not.toHaveBeenCalled();
        });

        it('files the smart form with the person and business context', async () => {
            const { result } = setup();

            await act(() => result.current.handleSubmit());

            expect(submitTanFilingApi).toHaveBeenCalledWith(
                1,
                'corporate',
                'govt_tan',
                {
                    peopleId: 'P-1',
                    authorizedPerson: 'John Doe',
                    salutation: 'Mr.',
                    entityType: 'Private Limited Company',
                    businessName: 'Peko Pvt Ltd',
                    dscAvailable: 'No',
                    businessAddress: '12 MG Road',
                },
                7
            );
        });

        it('shows a success toast and navigates to tracking on success', async () => {
            const { result } = setup();

            await act(() => result.current.handleSubmit());

            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'TAN application submitted successfully.', variant: 'success' },
            });
            expect(mockNavigate).toHaveBeenCalledWith(
                `${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`,
                {
                    state: {
                        application: expect.objectContaining({
                            id: 7,
                            status: 'COMPLETED',
                            paymentStatus: 'COMPLETED',
                            serviceName: 'TAN Registration',
                            legalBusinessName: 'Peko Pvt Ltd',
                        }),
                    },
                }
            );
            expect(result.current.isSubmitting).toBe(false);
        });

        it('shows an error toast and stays put when filing fails', async () => {
            (submitTanFilingApi as Mock).mockResolvedValue(null);
            const { result } = setup();

            await act(() => result.current.handleSubmit());

            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'Unable to submit the TAN application. Please try again.', variant: 'error' },
            });
            expect(mockNavigate).not.toHaveBeenCalled();
            expect(result.current.isSubmitting).toBe(false);
        });

        it('flags submitting while the filing is in flight', async () => {
            let resolve: (v: unknown) => void = () => {};
            (submitTanFilingApi as Mock).mockReturnValue(
                new Promise((r) => {
                    resolve = r;
                })
            );
            const { result } = setup();

            let pending: Promise<void> = Promise.resolve();
            act(() => {
                pending = result.current.handleSubmit();
            });
            expect(result.current.isSubmitting).toBe(true);

            await act(async () => {
                resolve({ applicationId: 1 });
                await pending;
            });
            expect(result.current.isSubmitting).toBe(false);
        });
    });
});
