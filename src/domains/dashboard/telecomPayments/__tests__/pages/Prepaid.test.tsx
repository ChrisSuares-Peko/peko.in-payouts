import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';
import { accessKeys } from '@utils/accessKeys';

import Prepaid from '../../pages/Prepaid';
import { MobilePlan, PrepaidFormData } from '../../types';

const mocks = vi.hoisted(() => ({
    dispatch: vi.fn(),
    addBeneficiaryApi: vi.fn(),
    getPrepaidPlans: vi.fn(),
    proceedValues: { current: {} as PrepaidFormData },
    plans: { current: [] as MobilePlan[] },
    locationState: { current: null as unknown },
}));

const plan: MobilePlan = {
    Amount: 10,
    Description: 'Talktime : Rs 7.47',
    LocationName: 'Mumbai',
    PlanName: 'Others',
    ServiceId: 1,
    ServiceProviderId: 1,
    ServiceProviderName: 'Airtel',
    Talktime: 7.47,
    Validity: 'NA',
};

const secondPlan: MobilePlan = {
    ...plan,
    Amount: 26,
    Description: 'Data : 1.5GB | Details : 1.5GB data valid for the same day till midnight.',
    Talktime: 0,
    Validity: '1 day',
};

beforeEach(() => {
    mocks.plans.current = [plan];
    mocks.locationState.current = null;
});

vi.stubGlobal('Moengage', undefined);

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mocks.dispatch,
    useAppSelector: (selector: (state: unknown) => unknown) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 42 },
                beneficiary: { refresh: false },
                benficiaryPrepaid: { prepaidBeneficiary: {} },
            },
        }),
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useLocation: () => ({ state: mocks.locationState.current }) };
});

vi.mock('../../api/index', () => ({
    AddBeneficiaryApi: mocks.addBeneficiaryApi,
    getPrepaidPlans: mocks.getPrepaidPlans,
}));

vi.mock('../../hooks/useMobileRechargeProviders', () => ({
    default: () => ({ prepaidProviders: [{ value: 'AIRTEL', label: 'Airtel' }], isLoading: false }),
}));

vi.mock('../../components/BeneficiariesList', () => ({
    default: () => <div data-testid="beneficiaries" />,
}));

vi.mock('../../components/forms/PrepaidForm', () => ({
    default: ({ onProceed }: { onProceed: (...args: unknown[]) => unknown }) => (
        <button
            type="button"
            onClick={() => onProceed(mocks.proceedValues.current, mocks.plans.current, ['Others'])}
        >
            Proceed
        </button>
    ),
}));

vi.mock('../../hooks/useGeneralApi', () => ({ default: () => ({ stateData: [] }) }));
vi.mock('../../hooks/usePayment', () => ({ default: () => ({ handlePrepaidPay: vi.fn() }) }));
vi.mock('../../hooks/useValidateRecharge', () => ({
    default: () => ({ validateRecharge: vi.fn() }),
}));

const formValues = (saveToBeneficiaries: boolean): PrepaidFormData => ({
    mobileNumber: '8820490416',
    serviceProvider: 'AIRTEL',
    circle: 'MUM',
    providerLabel: 'Airtel',
    circleLabel: 'Mumbai',
    saveToBeneficiaries,
    beneficiaryName: saveToBeneficiaries ? 'Milind Kumar' : '',
});

const savedToast = showToast({ description: 'Saved to beneficiaries', variant: 'success' });

const clickProceed = () =>
    act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Proceed' }));
    });

describe('Prepaid — saving the number to beneficiaries on Proceed', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.proceedValues.current = formValues(true);
    });

    it('stays on the form when the beneficiary cannot be saved, so the error shows there', async () => {
        mocks.addBeneficiaryApi.mockResolvedValue(false);
        render(<Prepaid />);

        await clickProceed();

        expect(mocks.addBeneficiaryApi).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'Proceed' })).toBeInTheDocument();
        expect(screen.queryByText('Available plans')).not.toBeInTheDocument();
        expect(mocks.dispatch).not.toHaveBeenCalledWith(savedToast);
    });

    it('does not show the plans until the save has succeeded', async () => {
        let resolveSave: (value: unknown) => void = () => {};
        mocks.addBeneficiaryApi.mockReturnValue(
            new Promise(resolve => {
                resolveSave = resolve;
            })
        );
        render(<Prepaid />);

        await clickProceed();
        expect(screen.queryByText('Available plans')).not.toBeInTheDocument();

        await act(async () => {
            resolveSave({ status: true, message: 'Beneficiary added successfully' });
        });

        expect(screen.getByText('Available plans')).toBeInTheDocument();
        expect(mocks.dispatch).toHaveBeenCalledWith(savedToast);
    });

    it('saves the number as a prepaid beneficiary under the given name', async () => {
        mocks.addBeneficiaryApi.mockResolvedValue({ status: true });
        render(<Prepaid />);

        await clickProceed();

        expect(mocks.addBeneficiaryApi).toHaveBeenCalledWith(
            expect.objectContaining({
                accessKey: accessKeys.prepaid,
                name: 'Milind Kumar',
                phoneNo: '8820490416',
                serviceProvider: 'AIRTEL',
                providerCircle: 'MUM',
            })
        );
    });

    it('goes straight to the plans without saving when the box is unchecked', async () => {
        mocks.proceedValues.current = formValues(false);
        render(<Prepaid />);

        await clickProceed();

        expect(mocks.addBeneficiaryApi).not.toHaveBeenCalled();
        expect(screen.getByText('Available plans')).toBeInTheDocument();
    });
});

describe('Prepaid — choosing a plan', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.proceedValues.current = formValues(false);
        mocks.plans.current = [plan, secondPlan];
    });

    const planCard = (amount: string) =>
        screen.getByText(amount).closest('[role="button"]') as HTMLElement;

    const expectHighlighted = (card: HTMLElement, highlighted: boolean) => {
        expect(card).toHaveAttribute('aria-pressed', String(highlighted));
        if (highlighted) {
            expect(card).toHaveClass('border-brandColor');
            expect(card).not.toHaveClass('border-transparent');
        } else {
            expect(card).toHaveClass('border-transparent');
            expect(card).not.toHaveClass('border-brandColor');
        }
    };

    it('reopens the plans with the chosen plan selected when the user cancels out of the payment review', async () => {
        mocks.getPrepaidPlans.mockResolvedValue({
            plans: [plan, secondPlan],
            planCategory: ['Others'],
        });
        mocks.locationState.current = {
            phoneNo: '8820490416',
            serviceProvider: 'AIRTEL',
            providerCircle: 'MUM',
            amount: '26',
            planKey: `${secondPlan.Amount}|${secondPlan.Validity}|${secondPlan.Description}`,
        };

        render(<Prepaid />);

        expect(await screen.findByText('Available plans')).toBeInTheDocument();
        expect(mocks.getPrepaidPlans).toHaveBeenCalledWith(
            expect.objectContaining({
                serviceProvider: 'AIRTEL',
                location: 'MUM',
                mobileNumber: '8820490416',
            })
        );
        expectHighlighted(planCard('₹26'), true);
        expectHighlighted(planCard('₹10'), false);
    });

    it('highlights the whole card of the selected plan and moves the highlight on click', async () => {
        render(<Prepaid />);
        await clickProceed();

        expectHighlighted(planCard('₹10'), true);
        expectHighlighted(planCard('₹26'), false);

        fireEvent.click(planCard('₹26'));

        expectHighlighted(planCard('₹26'), true);
        expectHighlighted(planCard('₹10'), false);
    });
});
