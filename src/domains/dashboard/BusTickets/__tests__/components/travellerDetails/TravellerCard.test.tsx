import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import TravellerCard from '../../../components/travellerDetails/TravellerCard';
import type { TravellerFormValues } from '../../../slices/busTicketSlice';

const employeeState = vi.hoisted(() => ({ list: [] as any[], purchased: true as boolean | undefined }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: any) => unknown) => sel({ reducer: { auth: { id: 1, role: 'corporate' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../hooks/usePhoneCodesApi', () => ({
    default: () => ({ phoneCodes: [{ label: '+91 India', value: '+91' }, { label: '+971 UAE', value: '+971' }] }),
}));

vi.mock('@src/domains/dashboard/Airline/hooks/useGetEmployeeApi', () => ({
    useGetEmployee: () => ({
        data: employeeState.list,
        isLoading: false,
        generateEmployeesDropdown: (list: any[]) => list,
    }),
}));

vi.mock('@src/hooks/useSubscriptionCheck', () => ({
    default: () => employeeState.purchased,
}));

// Replace the employee picker with buttons that drive its handleChange contract directly.
vi.mock('@components/atomic/inputs/SelectInputWithSearch', () => ({
    default: ({ handleChange, isDisabled, options }: any) => (
        <div data-testid="employee-select" data-disabled={String(!!isDisabled)}>
            {options.map((o: any) => (
                <button key={o.value} type="button" onClick={() => handleChange(o.value)}>
                    pick {o.value}
                </button>
            ))}
            <button type="button" onClick={() => handleChange('unknown')}>pick unknown</button>
            <button type="button" onClick={() => handleChange(undefined)}>clear employee</button>
        </div>
    ),
}));

const EMPLOYEE = {
    value: 'e1',
    label: 'John Kumar Rao',
    fullName: 'John Kumar Rao',
    dateOfBirth: '1990-05-20',
    gender: 'FEMALE',
    mobileNo: '9876543210',
    email: 'john@peko.one',
    addressLine1: '12 MG Road',
    addressLine2: 'Bangalore',
    passportNo: 'A1234567',
};

const SAVED: TravellerFormValues = {
    firstName: 'Asha',
    lastName: 'Rao',
    dob: '1990-01-01',
    gender: 'female',
    countryCode: '+91',
    phone: '9123456789',
    email: 'asha@peko.one',
    idType: 'Aadhaar',
    idNumber: '234567890123',
    address: 'Indiranagar',
    employee: '',
};

const makeRef = () => ({ current: null as any });

const submit = async (ref: { current: any }) => {
    await act(async () => {
        await ref.current.submitForm();
    });
};

describe('TravellerCard', () => {
    beforeEach(() => {
        employeeState.list = [];
        employeeState.purchased = true;
    });

    it('renders the passenger heading, seat number and the form', () => {
        render(<TravellerCard seatNumber="L4" passengerNumber={2} />);

        expect(screen.getByText('Adult Passenger 2')).toBeInTheDocument();
        expect(screen.getByText('Seat Number L4')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter first name')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter last name')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter phone number')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter email ID')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter ID number')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter address')).toBeInTheDocument();
    });

    it('defaults gender to male and country code to +91', () => {
        const ref = makeRef();
        render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

        expect(ref.current.values.gender).toBe('male');
        expect(ref.current.values.countryCode).toBe('+91');
        expect(screen.getByRole('radio', { name: 'Male' })).toBeChecked();
    });

    it('collapses and expands via click and keyboard on the header', () => {
        const { container } = render(<TravellerCard seatNumber="L4" passengerNumber={1} />);
        const header = screen.getByText('Adult Passenger 1').closest('[role="button"]') as HTMLElement;

        fireEvent.click(header);
        expect(screen.queryByText('Seat Number L4')).not.toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Enter first name')).not.toBeInTheDocument();
        expect(container.querySelector('.anticon-down')).toBeInTheDocument();

        fireEvent.keyDown(header, { key: 'Enter' });
        expect(screen.getByText('Seat Number L4')).toBeInTheDocument();

        fireEvent.keyDown(header, { key: ' ' });
        expect(screen.queryByText('Seat Number L4')).not.toBeInTheDocument();

        fireEvent.keyDown(header, { key: 'Escape' });
        expect(screen.queryByText('Seat Number L4')).not.toBeInTheDocument();
    });

    it('prefills the form from saved values', () => {
        const ref = makeRef();
        render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} savedValues={SAVED} />);

        expect(screen.getByPlaceholderText('Enter first name')).toHaveValue('Asha');
        expect(screen.getByPlaceholderText('Enter last name')).toHaveValue('Rao');
        expect(screen.getByPlaceholderText('Enter phone number')).toHaveValue('9123456789');
        expect(screen.getByPlaceholderText('Enter email ID')).toHaveValue('asha@peko.one');
        expect(screen.getByPlaceholderText('Enter ID number')).toHaveValue('234567890123');
        expect(screen.getByRole('radio', { name: 'Female' })).toBeChecked();
        expect(ref.current.values).toEqual(SAVED);
    });

    it('shows required-field errors when submitted empty', async () => {
        const ref = makeRef();
        render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

        await submit(ref);

        expect(await screen.findByText('Please enter the first name')).toBeInTheDocument();
        expect(screen.getByText('Please enter the last name')).toBeInTheDocument();
        expect(screen.getByText('Please select date of birth')).toBeInTheDocument();
        expect(screen.getByText('Please enter the phone number')).toBeInTheDocument();
        expect(screen.getByText('Please enter the email ID')).toBeInTheDocument();
        expect(screen.getByText('Please select ID type')).toBeInTheDocument();
        expect(screen.getByText('Please enter the ID number')).toBeInTheDocument();
    });

    it('validates the ID number against the chosen ID type', async () => {
        const ref = makeRef();
        render(
            <TravellerCard
                seatNumber="L4"
                passengerNumber={1}
                formRef={ref}
                savedValues={{ ...SAVED, idType: 'PAN Card', idNumber: '12345' }}
            />,
        );

        await submit(ref);

        expect(await screen.findByText('Please enter a valid PAN number (e.g. ABCDE1234F)')).toBeInTheDocument();
    });

    it('restricts ID number length based on the ID type', () => {
        render(<TravellerCard seatNumber="L4" passengerNumber={1} savedValues={{ ...SAVED, idType: 'Passport', idNumber: '' }} />);

        expect(screen.getByPlaceholderText('Enter ID number')).toHaveAttribute('maxlength', '8');
    });

    it('updates the country code from the code dropdown', () => {
        const ref = makeRef();
        render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

        const codeSelect = screen.getByText('+91 India').closest('.ant-select') as HTMLElement;
        fireEvent.mouseDown(codeSelect.querySelector('input')!);
        fireEvent.click(screen.getAllByText('+971 UAE').at(-1)!);

        expect(ref.current.values.countryCode).toBe('+971');
    });

    describe('use same contact checkbox', () => {
        it('is not rendered without onUseSameContact', () => {
            render(<TravellerCard seatNumber="L4" passengerNumber={1} savedValues={SAVED} />);

            expect(screen.queryByText(/Use the same contact information/)).not.toBeInTheDocument();
        });

        it('is disabled until both phone and email are filled', () => {
            render(<TravellerCard seatNumber="L4" passengerNumber={1} onUseSameContact={vi.fn()} />);

            expect(screen.getByRole('checkbox')).toBeDisabled();
        });

        it('passes the passenger phone/email when ticked and clears them when unticked', () => {
            const onUseSameContact = vi.fn();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} savedValues={SAVED} onUseSameContact={onUseSameContact} />);

            const checkbox = screen.getByRole('checkbox');
            expect(checkbox).toBeEnabled();
            fireEvent.click(checkbox);
            expect(onUseSameContact).toHaveBeenLastCalledWith('9123456789', 'asha@peko.one');
            expect(checkbox).toBeChecked();

            fireEvent.click(checkbox);
            expect(onUseSameContact).toHaveBeenLastCalledWith('', '');
            expect(checkbox).not.toBeChecked();
        });
    });

    describe('employee prefill', () => {
        it('hides the employee picker when there are no employees', () => {
            render(<TravellerCard seatNumber="L4" passengerNumber={1} />);

            expect(screen.queryByTestId('employee-select')).not.toBeInTheDocument();
        });

        it('disables the picker when payroll is not purchased', () => {
            employeeState.list = [EMPLOYEE];
            employeeState.purchased = false;
            render(<TravellerCard seatNumber="L4" passengerNumber={1} />);

            expect(screen.getByTestId('employee-select')).toHaveAttribute('data-disabled', 'true');
        });

        it('enables the picker when payroll is purchased', () => {
            employeeState.list = [EMPLOYEE];
            render(<TravellerCard seatNumber="L4" passengerNumber={1} />);

            expect(screen.getByTestId('employee-select')).toHaveAttribute('data-disabled', 'false');
        });

        it('fills the passenger fields from the selected employee', async () => {
            employeeState.list = [EMPLOYEE];
            const ref = makeRef();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

            await act(async () => {
                fireEvent.click(screen.getByText('pick e1'));
            });

            await waitFor(() => expect(screen.getByPlaceholderText('Enter first name')).toHaveValue('John'));
            expect(ref.current.values).toEqual(
                expect.objectContaining({
                    firstName: 'John',
                    lastName: 'Kumar Rao',
                    dob: '1990-05-20',
                    gender: 'female',
                    phone: '9876543210',
                    email: 'john@peko.one',
                    address: '12 MG Road Bangalore',
                    idNumber: '',
                }),
            );
            expect(ref.current.touched).toEqual({});
        });

        it('maps MALE employees to the male gender', async () => {
            employeeState.list = [{ ...EMPLOYEE, gender: 'MALE' }];
            const ref = makeRef();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

            await act(async () => {
                fireEvent.click(screen.getByText('pick e1'));
            });

            await waitFor(() => expect(ref.current.values.gender).toBe('male'));
        });

        it('also fills the passport number when Passport is already the ID type', async () => {
            employeeState.list = [EMPLOYEE];
            const ref = makeRef();
            render(
                <TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} savedValues={{ ...SAVED, idType: 'Passport', idNumber: '' }} />,
            );

            await act(async () => {
                fireEvent.click(screen.getByText('pick e1'));
            });

            await waitFor(() => expect(ref.current.values.idNumber).toBe('A1234567'));
        });

        it('fills the passport number when Passport is chosen after picking an employee', async () => {
            employeeState.list = [EMPLOYEE];
            const ref = makeRef();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

            await act(async () => {
                fireEvent.click(screen.getByText('pick e1'));
            });
            await waitFor(() => expect(ref.current.values.firstName).toBe('John'));

            const idTypeSelect = screen.getByText('Select ID type').closest('.ant-select') as HTMLElement;
            fireEvent.mouseDown(idTypeSelect.querySelector('input')!);
            await act(async () => {
                fireEvent.click(screen.getAllByText('Passport').at(-1)!);
            });

            await waitFor(() => expect(ref.current.values.idNumber).toBe('A1234567'));
            expect(ref.current.values.idType).toBe('Passport');
        });

        it('does not touch the ID number when a non-passport ID type is chosen', async () => {
            employeeState.list = [EMPLOYEE];
            const ref = makeRef();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} />);

            await act(async () => {
                fireEvent.click(screen.getByText('pick e1'));
            });
            const idTypeSelect = screen.getByText('Select ID type').closest('.ant-select') as HTMLElement;
            fireEvent.mouseDown(idTypeSelect.querySelector('input')!);
            await act(async () => {
                fireEvent.click(screen.getAllByText('Aadhaar').at(-1)!);
            });

            await waitFor(() => expect(ref.current.values.idType).toBe('Aadhaar'));
            expect(ref.current.values.idNumber).toBe('');
        });

        it('re-expands a collapsed card after picking an employee', async () => {
            employeeState.list = [EMPLOYEE];
            render(<TravellerCard seatNumber="L4" passengerNumber={1} />);

            fireEvent.click(screen.getByText('Adult Passenger 1'));
            expect(screen.queryByPlaceholderText('Enter first name')).not.toBeInTheDocument();

            await act(async () => {
                fireEvent.click(screen.getByText('pick e1'));
            });

            await waitFor(() => expect(screen.getByPlaceholderText('Enter first name')).toHaveValue('John'));
        });

        it('ignores an employee id that is not in the list', async () => {
            employeeState.list = [EMPLOYEE];
            const ref = makeRef();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} savedValues={SAVED} />);

            await act(async () => {
                fireEvent.click(screen.getByText('pick unknown'));
            });

            expect(ref.current.values.firstName).toBe('Asha');
        });

        it('clears the prefilled fields when the employee is deselected', async () => {
            employeeState.list = [EMPLOYEE];
            const ref = makeRef();
            render(<TravellerCard seatNumber="L4" passengerNumber={1} formRef={ref} savedValues={SAVED} />);

            await act(async () => {
                fireEvent.click(screen.getByText('clear employee'));
            });

            await waitFor(() => expect(ref.current.values.firstName).toBe(''));
            expect(ref.current.values).toEqual(
                expect.objectContaining({
                    lastName: '',
                    dob: '',
                    gender: 'male',
                    phone: '',
                    email: '',
                    address: '',
                    idNumber: '',
                    // ID type and country code are intentionally kept
                    idType: 'Aadhaar',
                    countryCode: '+91',
                }),
            );
        });
    });
});
